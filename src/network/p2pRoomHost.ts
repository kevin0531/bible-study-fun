import type { DataConnection, Peer } from 'peerjs';
import { PartyRoomCore } from '../../shared/partyEngine';
import type { ClientMessage, ServerMessage } from '../../shared/protocol';
import { sanitizeRoomCode } from '../../shared/sanitize';

const PEER_PREFIX = 'bsp-jw-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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

/**
 * 零伺服器 WebRTC P2P 多人引擎（PeerJS），讓 GitHub Pages 靜態網址直接支援 iOS／Android 掃碼同樂。
 * 房主端直接跑 PartyRoomCore 權威邏輯，訪客透過 DataChannel 即時同步。
 */
export class P2pPartyEngine {
  private peer: Peer | null = null;
  private role: 'idle' | 'host' | 'guest' = 'idle';
  private myPlayerId = randomId('pl');
  private core: PartyRoomCore | null = null;
  private guestConns = new Map<string, DataConnection>();
  private hostConn: DataConnection | null = null;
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
      await this.startAsHost(msg);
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
      this.hostConn.send(msg);
    }
  }

  public disconnect(): void {
    this.cleanup();
  }

  private cleanup(): void {
    if (this.core) {
      this.core.dispose();
      this.core = null;
    }
    for (const conn of this.guestConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    this.guestConns.clear();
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
  ): Promise<void> {
    this.cleanup();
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
      { mode: msg.mode, selectedGameId: msg.selectedGameId, maxRounds: msg.maxRounds },
      {
        onBroadcast: (serverMsg) => {
          this.onMessage(serverMsg);
          for (const conn of this.guestConns.values()) {
            if (conn.open) {
              try {
                conn.send(serverMsg);
              } catch {
                // ignore broken channel
              }
            }
          }
        },
        onSendTo: (targetId, serverMsg) => {
          if (targetId === this.myPlayerId) {
            this.onMessage(serverMsg);
          } else {
            const conn = this.guestConns.get(targetId);
            if (conn?.open) {
              try {
                conn.send(serverMsg);
              } catch {
                // ignore broken channel
              }
            }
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
      const peer = new PeerCtor(`${PEER_PREFIX}${code}`, { debug: 0 });
      this.peer = peer;

      peer.on('open', () => {
        this.onStatus('connected');
      });

      peer.on('connection', (conn) => {
        const guestId = randomId('pl');
        let joined = false;

        conn.on('data', (raw) => {
          if (!raw || typeof raw !== 'object' || !this.core) return;
          const clientMsg = raw as ClientMessage;
          if (typeof clientMsg.type !== 'string') return;

          try {
            if (clientMsg.type === 'join_room') {
              if (joined) return;
              const gp =
                clientMsg.player && typeof clientMsg.player === 'object'
                  ? clientMsg.player
                  : ({} as Record<string, unknown>);
              this.guestConns.set(guestId, conn);
              const result = this.core.addGuest(guestId, gp.name, gp.characterId);
              if (!result.ok) {
                conn.send({ type: 'error', message: result.message } satisfies ServerMessage);
                this.guestConns.delete(guestId);
              } else {
                joined = true;
              }
            } else if (joined) {
              this.core.handleAction(guestId, clientMsg);
            }
          } catch {
            // isolate malformed peer message
          }
        });

        conn.on('close', () => {
          this.guestConns.delete(guestId);
          if (joined) {
            this.core?.removePlayer(guestId);
          }
        });
      });

      peer.on('error', () => {
        this.onStatus('disconnected');
      });
    } catch {
      this.onStatus('disconnected');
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
    this.role = 'guest';
    this.onStatus('connecting');

    try {
      const PeerCtor = await this.loadPeerCtor();
      const peer = new PeerCtor(randomId('bspg'), { debug: 0 });
      this.peer = peer;

      const timeout = window.setTimeout(() => {
        if (!this.hostConn?.open) {
          this.onMessage({
            type: 'error',
            message: `無法連上房間 ${code}，請確認房主頁面仍保持開啟且代碼正確！`,
          });
          this.cleanup();
        }
      }, 9500);

      peer.on('open', () => {
        const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          window.clearTimeout(timeout);
          this.onStatus('connected');
          conn.send({ ...msg, code });
        });

        conn.on('data', (raw) => {
          if (!raw || typeof raw !== 'object') return;
          this.onMessage(raw as ServerMessage);
        });

        conn.on('close', () => {
          this.onMessage({ type: 'error', message: '與房主的連線已中斷。' });
          this.cleanup();
        });

        conn.on('error', () => {
          window.clearTimeout(timeout);
          this.onMessage({ type: 'error', message: `連線房間 ${code} 失敗，請再試一次！` });
          this.cleanup();
        });
      });

      peer.on('error', () => {
        window.clearTimeout(timeout);
        this.onMessage({
          type: 'error',
          message: `找不到房間 ${code}，請確認網路與代碼是否正確。`,
        });
        this.cleanup();
      });
    } catch {
      this.onMessage({ type: 'error', message: '無法啟動 P2P 跨平台連線模組。' });
      this.cleanup();
    }
  }
}
