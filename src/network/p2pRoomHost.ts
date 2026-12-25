import type { DataConnection, Peer } from 'peerjs';
import { PartyRoomCore } from '../../shared/partyEngine';
import type { ClientMessage, ServerMessage } from '../../shared/protocol';
import { sanitizeRoomCode } from '../../shared/sanitize';

const PEER_PREFIX = 'bsp-jw-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_GUEST_MSGS_PER_SEC = 35;
const MAX_GUEST_QUEUE_LEN = 32;
const MAX_HOST_CODE_RETRIES = 3;

const PEER_ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function generateCode(): string {
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

interface GuestRateBucket {
  windowStart: number;
  count: number;
}

interface GuestChannel {
  conn: DataConnection;
  queue: ServerMessage[];
  rate: GuestRateBucket;
}

/**
 * 零伺服器 WebRTC P2P 多人引擎（PeerJS），讓 GitHub Pages 靜態網址直接支援 iOS／Android 掃碼同樂。
 * 房主端直接跑 PartyRoomCore 權威邏輯，內建操作世代隔離（防非同步競態）、房號碰撞自癒與每訪客速率限流。
 */
export class P2pPartyEngine {
  private peer: Peer | null = null;
  private role: 'idle' | 'host' | 'guest' = 'idle';
  private myPlayerId = randomId('pl');
  private core: PartyRoomCore | null = null;
  private guestChannels = new Map<string, GuestChannel>();
  private hostConn: DataConnection | null = null;
  private joinTimeoutId: number | null = null;
  private opSeq = 0;
  private onMessage: (msg: ServerMessage) => void;
  private onStatus: (status: 'disconnected' | 'connecting' | 'connected') => void;

  constructor(
    onMessage: (msg: ServerMessage) => void,
    onStatus: (status: 'disconnected' | 'connecting' | 'connected') => void,
  ) {
    this.onMessage = onMessage;
    this.onStatus = onStatus;
  }

  public async send(msg: ClientMessage): Promise<void> {
    if (msg.type === 'create_room') {
      await this.startAsHost(msg, 0);
      return;
    }
    if (msg.type === 'join_room') {
      await this.joinAsGuest(msg);
      return;
    }
    if (msg.type === 'leave_room') {
      this.cleanup();
      return;
    }

    if (this.role === 'host' && this.core) {
      this.core.handleAction(this.myPlayerId, msg);
    } else if (this.role === 'guest' && this.hostConn?.open) {
      try {
        this.hostConn.send(msg);
      } catch {
        // ignore broken channel
      }
    }
  }

  public disconnect(): void {
    this.cleanup();
  }

  private clearJoinTimeout(): void {
    if (this.joinTimeoutId !== null) {
      window.clearTimeout(this.joinTimeoutId);
      this.joinTimeoutId = null;
    }
  }

  private allowGuestMessage(channel: GuestChannel): boolean {
    const now = Date.now();
    if (now - channel.rate.windowStart >= 1000) {
      channel.rate.windowStart = now;
      channel.rate.count = 1;
      return true;
    }
    channel.rate.count += 1;
    return channel.rate.count <= MAX_GUEST_MSGS_PER_SEC;
  }

  private sendToGuestChannel(channel: GuestChannel | undefined, msg: ServerMessage): void {
    if (!channel) return;
    if (channel.conn.open) {
      try {
        channel.conn.send(msg);
      } catch {
        // ignore broken channel
      }
    } else {
      if (channel.queue.length >= MAX_GUEST_QUEUE_LEN) {
        channel.queue.shift();
      }
      channel.queue.push(msg);
    }
  }

  private flushGuestQueue(channel: GuestChannel): void {
    while (channel.queue.length > 0 && channel.conn.open) {
      const next = channel.queue.shift();
      if (!next) continue;
      try {
        channel.conn.send(next);
      } catch {
        break;
      }
    }
  }

  private cleanup(): void {
    this.opSeq += 1;
    this.clearJoinTimeout();
    if (this.core) {
      this.core.dispose();
      this.core = null;
    }
    for (const ch of this.guestChannels.values()) {
      try {
        ch.conn.close();
      } catch {
        // ignore
      }
    }
    this.guestChannels.clear();
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch {
        // ignore
      }
      this.hostConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.role = 'idle';
    this.onStatus('disconnected');
  }

  private async loadPeerCtor(): Promise<typeof Peer> {
    const mod = await import('peerjs');
    return mod.Peer;
  }

  private async startAsHost(
    msg: Extract<ClientMessage, { type: 'create_room' }>,
    attempt: number,
  ): Promise<void> {
    this.cleanup();
    const mySeq = this.opSeq;
    this.role = 'host';
    this.myPlayerId = randomId('pl');
    this.onStatus('connecting');

    const code = generateCode();
    const rawPlayer =
      msg.player && typeof msg.player === 'object' ? msg.player : ({} as Record<string, unknown>);

    this.core = new PartyRoomCore(
      code,
      {
        id: this.myPlayerId,
        name: rawPlayer.name as string,
        characterId: rawPlayer.characterId as never,
      },
      {
        mode: msg.mode,
        matchFormat: msg.matchFormat,
        selectedGameId: msg.selectedGameId,
        maxRounds: msg.maxRounds,
      },
      {
        onBroadcast: (serverMsg) => {
          if (this.opSeq !== mySeq) return;
          this.onMessage(serverMsg);
          for (const ch of this.guestChannels.values()) {
            this.sendToGuestChannel(ch, serverMsg);
          }
        },
        onSendTo: (targetId, serverMsg) => {
          if (this.opSeq !== mySeq) return;
          if (targetId === this.myPlayerId) {
            this.onMessage(serverMsg);
          } else {
            this.sendToGuestChannel(this.guestChannels.get(targetId), serverMsg);
          }
        },
      },
    );

    // 房主立刻進入大廳，即使信令伺服器仍在握手也能先操作與補 AI
    this.onMessage({
      type: 'welcome',
      playerId: this.myPlayerId,
      room: this.core.getSnapshot(),
    });

    try {
      const PeerCtor = await this.loadPeerCtor();
      if (this.opSeq !== mySeq) return;

      const peer = new PeerCtor(`${PEER_PREFIX}${code}`, {
        debug: 0,
        pingInterval: 5000,
        config: PEER_ICE_CONFIG,
      });
      this.peer = peer;

      peer.on('open', () => {
        if (this.opSeq !== mySeq || this.peer !== peer) return;
        this.onStatus('connected');
      });

      // 手機切背景或網路短暫抖動時自動重新接回信令伺服器，保持房號不失效
      peer.on('disconnected', () => {
        if (this.opSeq === mySeq && this.peer === peer && !peer.destroyed) {
          this.onStatus('connecting');
          window.setTimeout(() => {
            if (this.opSeq === mySeq && this.peer === peer && !peer.destroyed && peer.disconnected) {
              try {
                peer.reconnect();
              } catch {
                this.onStatus('disconnected');
              }
            }
          }, 1200);
        }
      });

      peer.on('connection', (conn) => {
        if (this.opSeq !== mySeq) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          return;
        }
        const guestId = randomId('pl');
        const channel: GuestChannel = {
          conn,
          queue: [],
          rate: { windowStart: Date.now(), count: 0 },
        };
        let joined = false;

        conn.on('open', () => {
          this.flushGuestQueue(channel);
        });

        conn.on('data', (raw) => {
          if (this.opSeq !== mySeq || !raw || typeof raw !== 'object' || !this.core) return;
          if (!this.allowGuestMessage(channel)) return;

          const clientMsg = raw as ClientMessage;
          if (typeof clientMsg.type !== 'string') return;

          try {
            if (clientMsg.type === 'join_room') {
              if (joined) return;
              const gp =
                clientMsg.player && typeof clientMsg.player === 'object'
                  ? clientMsg.player
                  : ({} as Record<string, unknown>);
              this.guestChannels.set(guestId, channel);
              const result = this.core.addGuest(guestId, gp.name, gp.characterId);
              if (!result.ok) {
                this.sendToGuestChannel(channel, { type: 'error', message: result.message });
                this.guestChannels.delete(guestId);
              } else {
                joined = true;
                this.flushGuestQueue(channel);
              }
            } else if (joined) {
              this.core.handleAction(guestId, clientMsg);
            }
          } catch {
            // isolate malformed peer message
          }
        });

        conn.on('close', () => {
          this.guestChannels.delete(guestId);
          if (joined && this.opSeq === mySeq) {
            this.core?.removePlayer(guestId);
          }
        });
      });

      peer.on('error', (err) => {
        if (this.opSeq !== mySeq || this.peer !== peer) return;
        const errType = (err as { type?: string })?.type;
        if (errType === 'unavailable-id' && attempt < MAX_HOST_CODE_RETRIES) {
          // 隨機 4 碼房號碰巧撞號時，自動換新房號重連！
          void this.startAsHost(msg, attempt + 1);
          return;
        }
        this.onStatus('disconnected');
      });
    } catch {
      if (this.opSeq === mySeq) {
        this.onStatus('disconnected');
      }
    }
  }

  private async joinAsGuest(
    msg: Extract<ClientMessage, { type: 'join_room' }>,
  ): Promise<void> {
    const code = sanitizeRoomCode(msg.code);
    if (!code) {
      this.onMessage({ type: 'error', message: '房間代碼格式不正確（請輸入 4～6 碼英數）。' });
      return;
    }

    this.cleanup();
    const mySeq = this.opSeq;
    this.role = 'guest';
    this.onStatus('connecting');

    try {
      const PeerCtor = await this.loadPeerCtor();
      if (this.opSeq !== mySeq) return;

      const peer = new PeerCtor(randomId('bspg'), {
        debug: 0,
        pingInterval: 5000,
        config: PEER_ICE_CONFIG,
      });
      this.peer = peer;

      this.joinTimeoutId = window.setTimeout(() => {
        if (this.opSeq === mySeq && !this.hostConn?.open) {
          this.onMessage({
            type: 'error',
            message: `無法連上房間 ${code}，請確認房主頁面顯示「房間已就緒」且代碼正確！`,
          });
          this.cleanup();
        }
      }, 14000);

      peer.on('open', () => {
        if (this.opSeq !== mySeq || this.peer !== peer) return;
        const conn = peer.connect(`${PEER_PREFIX}${code}`, {
          reliable: true,
          serialization: 'json',
        });
        this.hostConn = conn;

        conn.on('open', () => {
          if (this.opSeq !== mySeq) return;
          this.clearJoinTimeout();
          this.onStatus('connected');
          conn.send({ ...msg, code });
        });

        conn.on('data', (raw) => {
          if (this.opSeq !== mySeq || !raw || typeof raw !== 'object') return;
          this.onMessage(raw as ServerMessage);
        });

        conn.on('close', () => {
          if (this.opSeq !== mySeq) return;
          this.clearJoinTimeout();
          this.onMessage({ type: 'error', message: '與房主的連線已中斷。' });
          this.cleanup();
        });

        conn.on('error', () => {
          if (this.opSeq !== mySeq) return;
          this.clearJoinTimeout();
          this.onMessage({ type: 'error', message: `連線房間 ${code} 失敗，請再試一次！` });
          this.cleanup();
        });
      });

      peer.on('disconnected', () => {
        if (this.opSeq === mySeq && this.peer === peer && !peer.destroyed) {
          try {
            peer.reconnect();
          } catch {
            // ignore
          }
        }
      });

      peer.on('error', () => {
        if (this.opSeq !== mySeq || this.peer !== peer) return;
        this.clearJoinTimeout();
        this.onMessage({
          type: 'error',
          message: `找不到房間 ${code}，請確認房主已開房且網路暢通。`,
        });
        this.cleanup();
      });
    } catch {
      if (this.opSeq === mySeq) {
        this.clearJoinTimeout();
        this.onMessage({ type: 'error', message: '無法啟動跨平台多人連線模組。' });
        this.cleanup();
      }
    }
  }
}
