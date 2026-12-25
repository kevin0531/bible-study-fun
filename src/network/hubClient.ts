import type { DataConnection, Peer } from 'peerjs';
import {
  getTodayDateKey,
  hashClientKey,
  mergeDailyLeaderboard,
} from '../../shared/leaderboard';
import {
  type DailyLeaderboardEntry,
  type HubChatMessage,
  type HubSnapshot,
  MAX_ACTIVE_ROOMS,
  type RoomDirectoryItem,
  type ServerMessage,
} from '../../shared/protocol';
import {
  sanitizeCharacterId,
  sanitizeChatText,
  sanitizeMatchFormat,
  sanitizeMiniGameId,
  sanitizeName,
  sanitizePartyMode,
  sanitizeRoomCode,
} from '../../shared/sanitize';
import type { CharacterId } from '../data/characters';

const HUB_LEADER_PEER_ID = 'bsp-jw-v1-MAIN-HUB';
const MAX_HUB_CHAT = 60;
const MAX_HUB_ROOMS = MAX_ACTIVE_ROOMS;
const MAX_HUB_MSGS_PER_SEC = 18;
const HUB_CHAT_COOLDOWN_MS = 600;
const HUB_SCORE_COOLDOWN_MS = 1500;
const STALE_ROOM_TTL_MS = 45_000;
const STORAGE_LB_KEY = 'bible-study-fun-daily-lb-v1';
const STORAGE_DEVICE_KEY = 'bible-study-fun-device-id-v1';
const SESSION_IP_HASH_KEY = 'bible-study-fun-ip-hash-v1';

function getOrCreateDeviceIpFallback(): string {
  try {
    const cachedIpHash = window.sessionStorage.getItem(SESSION_IP_HASH_KEY);
    if (cachedIpHash && /^ip_[a-f0-9]{8,24}$/.test(cachedIpHash)) {
      return cachedIpHash;
    }
    let devId = window.localStorage.getItem(STORAGE_DEVICE_KEY);
    if (!devId) {
      devId = `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      window.localStorage.setItem(STORAGE_DEVICE_KEY, devId);
    }
    return hashClientKey(devId, 'dev');
  } catch {
    return hashClientKey(`ephemeral_${Math.random()}`, 'dev');
  }
}

const HUB_ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

type HubWireMessage =
  | { type: 'hub_hello'; entries?: DailyLeaderboardEntry[] }
  | { type: 'hub_chat'; senderName: string; characterId?: CharacterId; text: string }
  | { type: 'hub_submit_scores'; entries: DailyLeaderboardEntry[] }
  | { type: 'hub_publish_room'; item: RoomDirectoryItem }
  | { type: 'hub_remove_room'; code: string }
  | { type: 'hub_state'; hub: HubSnapshot };

export type HubStatus = 'connecting' | 'connected' | 'offline';

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function loadLocalDailyLeaderboard(todayKey: string): DailyLeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_LB_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { dateKey?: string; entries?: unknown[] };
    if (!parsed || parsed.dateKey !== todayKey || !Array.isArray(parsed.entries)) {
      window.localStorage.removeItem(STORAGE_LB_KEY);
      return [];
    }
    return mergeDailyLeaderboard([], parsed.entries, todayKey);
  } catch {
    return [];
  }
}

function saveLocalDailyLeaderboard(todayKey: string, entries: DailyLeaderboardEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_LB_KEY, JSON.stringify({ dateKey: todayKey, entries }));
  } catch {
    // ignore Safari private browsing / storage quota errors
  }
}

/**
 * 大廳中樞連線客戶端（負責「大廳主聊天室」與「即時各房間狀態看板」）：
 * - 本機開發模式直接走 WebSocket (/ws)
 * - GitHub Pages 靜態模式自動透過 PeerJS 無伺服器中樞推舉＋斷線自動接棒！
 */
export class MainHubClient {
  private transport: 'ws' | 'p2p';
  private ws: WebSocket | null = null;

  private peer: Peer | null = null;
  private p2pRole: 'idle' | 'leader' | 'member' = 'idle';
  private memberConns = new Map<string, DataConnection>();
  private leaderConn: DataConnection | null = null;
  private memberChatLastAt = new Map<string, number>();
  private memberScoreLastAt = new Map<string, number>();
  private memberRateBuckets = new Map<string, { windowStart: number; count: number }>();
  private roomOwnerByCode = new Map<string, string>();
  private connectSeq = 0;

  private leaderRooms = new Map<string, RoomDirectoryItem>();
  private leaderChat: HubChatMessage[] = [];
  private dateKey: string;
  private leaderLeaderboard: DailyLeaderboardEntry[] = [];
  private lastSnapshot: HubSnapshot;
  private myHostedRoom: RoomDirectoryItem | null = null;
  private clientIpHash: string;

  private sweepTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private destroyed = false;

  private onSnapshot: (hub: HubSnapshot) => void;
  private onStatus: (status: HubStatus) => void;

  constructor(onSnapshot: (hub: HubSnapshot) => void, onStatus: (status: HubStatus) => void) {
    this.onSnapshot = onSnapshot;
    this.onStatus = onStatus;
    this.dateKey = getTodayDateKey();
    this.clientIpHash = getOrCreateDeviceIpFallback();
    this.leaderLeaderboard = loadLocalDailyLeaderboard(this.dateKey);
    this.lastSnapshot = {
      rooms: [],
      chat: [],
      leaderboard: this.leaderLeaderboard,
      dateKey: this.dateKey,
      onlineCount: 1,
    };
    const customWs = import.meta.env.VITE_WS_URL as string | undefined;
    this.transport = import.meta.env.DEV || Boolean(customWs) ? 'ws' : 'p2p';
  }

  public getClientIpHash(): string {
    return this.clientIpHash;
  }

  public connect(): void {
    this.destroyed = false;
    this.ensureFreshDate();
    this.onSnapshot(this.lastSnapshot);
    void this.resolvePublicIpHash();
    if (this.transport === 'ws') {
      this.connectWs();
    } else {
      void this.connectP2pHub();
    }
  }

  /**
   * 靜態模式（GitHub Pages）下，靜默取得公網 IP 並於本機立即單向雜湊（不儲存也不傳輸原始 IP），
   * 讓同網路／同 IP 的裝置在每日高分榜中能準確只保留最高分 1 筆。
   */
  private async resolvePublicIpHash(): Promise<void> {
    if (this.clientIpHash.startsWith('ip_')) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2800);
    try {
      const res = await fetch('https://api.ipify.org?format=json', { signal: ctrl.signal });
      if (!res.ok) return;
      const data = (await res.json()) as { ip?: string };
      if (data?.ip && typeof data.ip === 'string') {
        const hashed = hashClientKey(data.ip, 'ip');
        if (hashed) {
          this.clientIpHash = hashed;
          try {
            window.sessionStorage.setItem(SESSION_IP_HASH_KEY, hashed);
          } catch {
            // ignore
          }
        }
      }
    } catch {
      // 離線或遭阻擋時自動維持 dev_ 裝置雜湊，不影響功能亦不報錯
    } finally {
      window.clearTimeout(timer);
    }
  }

  private ensureFreshDate(): boolean {
    const today = getTodayDateKey();
    if (today !== this.dateKey) {
      this.dateKey = today;
      this.leaderLeaderboard = [];
      saveLocalDailyLeaderboard(today, []);
      this.lastSnapshot = {
        ...this.lastSnapshot,
        dateKey: today,
        leaderboard: [],
      };
      return true;
    }
    return false;
  }

  public submitScores(entries: DailyLeaderboardEntry[]): void {
    if (!entries.length) return;
    this.ensureFreshDate();
    this.leaderLeaderboard = mergeDailyLeaderboard(
      this.leaderLeaderboard,
      entries,
      this.dateKey,
    );
    saveLocalDailyLeaderboard(this.dateKey, this.leaderLeaderboard);
    this.lastSnapshot = {
      ...this.lastSnapshot,
      dateKey: this.dateKey,
      leaderboard: this.leaderLeaderboard.map((e) => ({ ...e })),
    };
    this.onSnapshot(this.lastSnapshot);

    if (this.transport === 'ws') {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'hub_submit_scores', entries }));
      }
      return;
    }

    if (this.p2pRole === 'leader') {
      this.broadcastLeaderHub();
    } else if (this.p2pRole === 'member' && this.leaderConn?.open) {
      try {
        this.leaderConn.send({
          type: 'hub_submit_scores',
          entries,
        } satisfies HubWireMessage);
      } catch {
        // ignore
      }
    }
  }

  public disconnect(): void {
    this.destroyed = true;
    this.clearTimers();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.cleanupP2p();
    this.onStatus('offline');
  }

  public sendChat(senderName: string, text: string, characterId?: CharacterId): void {
    const cleanText = sanitizeChatText(text);
    if (!cleanText) return;
    const cleanName = sanitizeName(senderName, '考查班訪客');

    if (this.transport === 'ws') {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(
          JSON.stringify({
            type: 'hub_send_chat',
            senderName: cleanName,
            characterId,
            text: cleanText,
          }),
        );
      }
      return;
    }

    if (this.p2pRole === 'leader') {
      this.leaderHandleChat('self', cleanName, cleanText, characterId);
    } else if (this.p2pRole === 'member' && this.leaderConn?.open) {
      try {
        this.leaderConn.send({
          type: 'hub_chat',
          senderName: cleanName,
          characterId,
          text: cleanText,
        } satisfies HubWireMessage);
      } catch {
        // ignore
      }
    } else {
      // 尚未連上網路時先本機顯示，確保體驗不中斷
      this.leaderHandleChat('self', cleanName, cleanText, characterId);
    }
  }

  public publishRoom(item: RoomDirectoryItem): void {
    if (item.code === 'SOLO') return;
    this.myHostedRoom = { ...item, updatedAt: Date.now() };
    if (this.transport === 'ws') return; // WS 伺服器本身已自動廣播

    if (this.p2pRole === 'leader') {
      this.leaderRooms.set(item.code, this.myHostedRoom);
      this.roomOwnerByCode.set(item.code, 'self');
      this.broadcastLeaderHub();
    } else if (this.p2pRole === 'member' && this.leaderConn?.open) {
      try {
        this.leaderConn.send({
          type: 'hub_publish_room',
          item: this.myHostedRoom,
        } satisfies HubWireMessage);
      } catch {
        // ignore
      }
    }
  }

  public unpublishRoom(code: string): void {
    if (this.myHostedRoom?.code === code) {
      this.myHostedRoom = null;
    }
    if (this.transport === 'ws') return;

    if (this.p2pRole === 'leader') {
      this.leaderRooms.delete(code);
      this.roomOwnerByCode.delete(code);
      this.broadcastLeaderHub();
    } else if (this.p2pRole === 'member' && this.leaderConn?.open) {
      try {
        this.leaderConn.send({ type: 'hub_remove_room', code } satisfies HubWireMessage);
      } catch {
        // ignore
      }
    }
  }

  private clearTimers(): void {
    if (this.sweepTimer !== null) {
      window.clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private connectWs(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.onStatus('connecting');
    const customWs = import.meta.env.VITE_WS_URL as string | undefined;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = customWs || `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.onStatus('connected');
      this.ensureFreshDate();
      ws.send(JSON.stringify({ type: 'hub_subscribe' }));
      if (this.leaderLeaderboard.length > 0) {
        ws.send(
          JSON.stringify({
            type: 'hub_submit_scores',
            entries: this.leaderLeaderboard.slice(0, 12),
          }),
        );
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ServerMessage;
        if (msg.type === 'hub_state') {
          this.ensureFreshDate();
          const mergedLb = mergeDailyLeaderboard(
            this.leaderLeaderboard,
            msg.hub.leaderboard ?? [],
            this.dateKey,
          );
          this.leaderLeaderboard = mergedLb;
          saveLocalDailyLeaderboard(this.dateKey, mergedLb);
          const nextSnap: HubSnapshot = {
            ...msg.hub,
            dateKey: this.dateKey,
            leaderboard: mergedLb,
          };
          this.lastSnapshot = nextSnap;
          this.onSnapshot(nextSnap);
        }
      } catch {
        // ignore
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
        if (!this.destroyed) {
          this.onStatus('offline');
          this.reconnectTimer = window.setTimeout(() => {
            if (!this.destroyed) this.connectWs();
          }, 2500);
        }
      }
    };

    ws.onerror = () => {
      if (this.ws === ws) {
        this.ws = null;
        this.transport = 'p2p';
        void this.connectP2pHub();
      }
    };
  }

  private allowMemberMessage(mid: string): boolean {
    const now = Date.now();
    const bucket = this.memberRateBuckets.get(mid);
    if (!bucket || now - bucket.windowStart >= 1000) {
      this.memberRateBuckets.set(mid, { windowStart: now, count: 1 });
      return true;
    }
    bucket.count += 1;
    return bucket.count <= MAX_HUB_MSGS_PER_SEC;
  }

  private sanitizePublishedRoom(raw: RoomDirectoryItem): RoomDirectoryItem | null {
    const validCode = sanitizeRoomCode(raw.code);
    if (!validCode) return null;
    const status =
      raw.status === 'waiting' || raw.status === 'playing' || raw.status === 'finished'
        ? raw.status
        : 'waiting';
    const playerCount = Math.max(1, Math.min(8, Math.floor(Number(raw.playerCount) || 1)));
    const statusLabel =
      typeof raw.statusLabel === 'string'
        ? raw.statusLabel.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 32) || '等待加入中'
        : '等待加入中';
    return {
      code: validCode,
      hostName: sanitizeName(raw.hostName, '房主'),
      hostCharacterId: sanitizeCharacterId(raw.hostCharacterId, 'moses'),
      mode: sanitizePartyMode(raw.mode),
      matchFormat: sanitizeMatchFormat(raw.matchFormat),
      selectedGameId: sanitizeMiniGameId(raw.selectedGameId, 'trait-link-match'),
      phase: raw.phase,
      status,
      statusLabel,
      playerCount,
      maxPlayers: 8,
      joinable: Boolean(raw.joinable) && playerCount < 8 && status !== 'playing',
      updatedAt: Date.now(),
    };
  }

  private cleanupP2p(): void {
    this.connectSeq += 1;
    for (const conn of this.memberConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    this.memberConns.clear();
    this.memberChatLastAt.clear();
    this.memberScoreLastAt.clear();
    this.memberRateBuckets.clear();
    this.roomOwnerByCode.clear();
    if (this.leaderConn) {
      try {
        this.leaderConn.close();
      } catch {
        // ignore
      }
      this.leaderConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.p2pRole = 'idle';
  }

  private async connectP2pHub(): Promise<void> {
    if (this.destroyed) return;
    this.clearTimers();
    this.cleanupP2p();
    const mySeq = this.connectSeq;
    this.onStatus('connecting');

    try {
      const { Peer: PeerCtor } = await import('peerjs');
      if (this.destroyed || this.connectSeq !== mySeq) return;

      // 嘗試成為大廳中樞主控（若已有人擔任，會觸發 unavailable-id 並無縫轉為成員連線！）
      const peer = new PeerCtor(HUB_LEADER_PEER_ID, {
        debug: 0,
        pingInterval: 5000,
        config: HUB_ICE_CONFIG,
      });
      this.peer = peer;

      peer.on('open', () => {
        if (this.destroyed || this.connectSeq !== mySeq || this.peer !== peer) return;
        this.p2pRole = 'leader';
        this.onStatus('connected');

        // 接棒時保留既有快取聊天與房間，避免斷層
        if (this.leaderChat.length === 0 && this.lastSnapshot.chat.length > 0) {
          this.leaderChat = [...this.lastSnapshot.chat];
        }
        const now = Date.now();
        for (const r of this.lastSnapshot.rooms) {
          if (
            now - r.updatedAt < STALE_ROOM_TTL_MS &&
            !this.leaderRooms.has(r.code) &&
            this.leaderRooms.size < MAX_HUB_ROOMS
          ) {
            this.leaderRooms.set(r.code, r);
          }
        }
        if (this.myHostedRoom) {
          this.leaderRooms.set(this.myHostedRoom.code, { ...this.myHostedRoom, updatedAt: now });
          this.roomOwnerByCode.set(this.myHostedRoom.code, 'self');
        }
        this.broadcastLeaderHub();

        // 定期清理已離線的幽靈房間，並於跨午夜 00:00 自動換日重置排行榜
        this.sweepTimer = window.setInterval(() => {
          const cutoff = Date.now() - STALE_ROOM_TTL_MS;
          let changed = this.ensureFreshDate();
          for (const [code, item] of this.leaderRooms.entries()) {
            if (code === this.myHostedRoom?.code) continue;
            if (item.updatedAt < cutoff) {
              this.leaderRooms.delete(code);
              this.roomOwnerByCode.delete(code);
              changed = true;
            }
          }
          if (changed) this.broadcastLeaderHub();
        }, 10_000);
      });

      peer.on('connection', (conn) => {
        if (this.destroyed || this.connectSeq !== mySeq) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          return;
        }
        const mid = uid('hm');
        this.memberConns.set(mid, conn);

        conn.on('open', () => {
          this.broadcastLeaderHub();
        });

        conn.on('data', (raw) => {
          if (this.connectSeq !== mySeq || !raw || typeof raw !== 'object') return;
          if (!this.allowMemberMessage(mid)) return;

          const msg = raw as HubWireMessage;
          if (msg.type === 'hub_hello') {
            if (Array.isArray(msg.entries) && msg.entries.length > 0) {
              this.ensureFreshDate();
              this.leaderLeaderboard = mergeDailyLeaderboard(
                this.leaderLeaderboard,
                msg.entries.slice(0, 12),
                this.dateKey,
              );
              saveLocalDailyLeaderboard(this.dateKey, this.leaderLeaderboard);
            }
            this.broadcastLeaderHub();
          } else if (msg.type === 'hub_chat') {
            this.leaderHandleChat(mid, msg.senderName, msg.text, msg.characterId);
          } else if (msg.type === 'hub_submit_scores' && Array.isArray(msg.entries)) {
            const now = Date.now();
            if (now - (this.memberScoreLastAt.get(mid) ?? 0) < HUB_SCORE_COOLDOWN_MS) return;
            this.memberScoreLastAt.set(mid, now);
            this.ensureFreshDate();
            this.leaderLeaderboard = mergeDailyLeaderboard(
              this.leaderLeaderboard,
              msg.entries.slice(0, 8),
              this.dateKey,
            );
            saveLocalDailyLeaderboard(this.dateKey, this.leaderLeaderboard);
            this.broadcastLeaderHub();
          } else if (msg.type === 'hub_publish_room' && msg.item) {
            const cleanItem = this.sanitizePublishedRoom(msg.item);
            if (!cleanItem) return;
            const existingOwner = this.roomOwnerByCode.get(cleanItem.code);
            // 防劫持：只允許原發佈者（或接棒後尚無主人的快取房）更新該房號
            if (existingOwner && existingOwner !== mid) return;
            if (!this.leaderRooms.has(cleanItem.code) && this.leaderRooms.size >= MAX_HUB_ROOMS) {
              return;
            }
            this.roomOwnerByCode.set(cleanItem.code, mid);
            this.leaderRooms.set(cleanItem.code, cleanItem);
            this.broadcastLeaderHub();
          } else if (msg.type === 'hub_remove_room') {
            const validCode = sanitizeRoomCode(msg.code);
            if (!validCode) return;
            const owner = this.roomOwnerByCode.get(validCode);
            if (owner && owner !== mid) return;
            this.roomOwnerByCode.delete(validCode);
            if (this.leaderRooms.delete(validCode)) {
              this.broadcastLeaderHub();
            }
          }
        });

        conn.on('close', () => {
          this.memberConns.delete(mid);
          this.memberChatLastAt.delete(mid);
          this.memberScoreLastAt.delete(mid);
          this.memberRateBuckets.delete(mid);
          // 房主離線時立即清除其公開房間，避免 45 秒幽靈房間殘留
          for (const [code, owner] of this.roomOwnerByCode.entries()) {
            if (owner === mid) {
              this.roomOwnerByCode.delete(code);
              this.leaderRooms.delete(code);
            }
          }
          this.broadcastLeaderHub();
        });
      });

      peer.on('disconnected', () => {
        if (this.connectSeq === mySeq && this.peer === peer && !peer.destroyed && !this.destroyed) {
          try {
            peer.reconnect();
          } catch {
            // ignore
          }
        }
      });

      peer.on('error', (err) => {
        if (this.destroyed || this.connectSeq !== mySeq || this.peer !== peer) return;
        const errType = (err as { type?: string })?.type;
        if (errType === 'unavailable-id') {
          // 已有大廳主控在線 → 轉為成員直接連上主控！
          void this.connectAsP2pMember();
        } else {
          this.onStatus('offline');
          this.scheduleHubReconnect(2500);
        }
      });
    } catch {
      if (this.connectSeq === mySeq) {
        this.onStatus('offline');
      }
    }
  }

  private async connectAsP2pMember(): Promise<void> {
    if (this.destroyed) return;
    this.cleanupP2p();
    const mySeq = this.connectSeq;
    this.p2pRole = 'member';
    this.onStatus('connecting');

    try {
      const { Peer: PeerCtor } = await import('peerjs');
      if (this.destroyed || this.connectSeq !== mySeq) return;

      const peer = new PeerCtor(uid('bsphub'), {
        debug: 0,
        pingInterval: 5000,
        config: HUB_ICE_CONFIG,
      });
      this.peer = peer;

      const handshakeTimeout = window.setTimeout(() => {
        if (this.connectSeq === mySeq && !this.leaderConn?.open && !this.destroyed) {
          this.scheduleHubReconnect(500);
        }
      }, 7000);

      peer.on('open', () => {
        if (this.destroyed || this.connectSeq !== mySeq || this.peer !== peer) return;
        const conn = peer.connect(HUB_LEADER_PEER_ID, {
          reliable: true,
          serialization: 'json',
        });
        this.leaderConn = conn;

        conn.on('open', () => {
          if (this.connectSeq !== mySeq) return;
          window.clearTimeout(handshakeTimeout);
          this.onStatus('connected');
          this.ensureFreshDate();
          try {
            conn.send({
              type: 'hub_hello',
              entries: this.leaderLeaderboard.slice(0, 12),
            } satisfies HubWireMessage);
            if (this.myHostedRoom) {
              conn.send({
                type: 'hub_publish_room',
                item: { ...this.myHostedRoom, updatedAt: Date.now() },
              } satisfies HubWireMessage);
            }
          } catch {
            // ignore
          }
        });

        conn.on('data', (raw) => {
          if (this.connectSeq !== mySeq || !raw || typeof raw !== 'object') return;
          const msg = raw as HubWireMessage;
          if (msg.type === 'hub_state' && msg.hub) {
            this.ensureFreshDate();
            const mergedLb = mergeDailyLeaderboard(
              this.leaderLeaderboard,
              msg.hub.leaderboard ?? [],
              this.dateKey,
            );
            this.leaderLeaderboard = mergedLb;
            saveLocalDailyLeaderboard(this.dateKey, mergedLb);
            const nextSnap: HubSnapshot = {
              ...msg.hub,
              dateKey: this.dateKey,
              leaderboard: mergedLb,
            };
            this.lastSnapshot = nextSnap;
            this.onSnapshot(nextSnap);
          }
        });

        conn.on('close', () => {
          window.clearTimeout(handshakeTimeout);
          if (!this.destroyed && this.connectSeq === mySeq) {
            // 主控離線，隨機微延遲後重新競選／接棒，保留聊天室與房間清單！
            this.onStatus('connecting');
            this.scheduleHubReconnect(350 + Math.floor(Math.random() * 850));
          }
        });

        conn.on('error', () => {
          window.clearTimeout(handshakeTimeout);
          if (!this.destroyed && this.connectSeq === mySeq) {
            this.scheduleHubReconnect(900);
          }
        });
      });

      peer.on('error', () => {
        window.clearTimeout(handshakeTimeout);
        if (!this.destroyed && this.connectSeq === mySeq) {
          this.scheduleHubReconnect(1400);
        }
      });
    } catch {
      this.onStatus('offline');
    }
  }

  private scheduleHubReconnect(delayMs: number): void {
    if (this.destroyed) return;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.destroyed) {
        void this.connectP2pHub();
      }
    }, delayMs);
  }

  private leaderHandleChat(
    senderKey: string,
    rawName: string,
    rawText: string,
    characterId?: CharacterId,
  ): void {
    const cleanText = sanitizeChatText(rawText);
    if (!cleanText) return;
    const now = Date.now();
    const prev = this.memberChatLastAt.get(senderKey) ?? 0;
    if (now - prev < HUB_CHAT_COOLDOWN_MS) return;
    this.memberChatLastAt.set(senderKey, now);

    const entry: HubChatMessage = {
      id: uid('hchat'),
      ts: now,
      senderName: sanitizeName(rawName, '考查班訪客'),
      characterId: characterId ? sanitizeCharacterId(characterId, 'moses') : undefined,
      text: cleanText,
    };
    this.leaderChat = [...this.leaderChat, entry].slice(-MAX_HUB_CHAT);
    this.broadcastLeaderHub();
  }

  private broadcastLeaderHub(): void {
    this.ensureFreshDate();
    const snapshot: HubSnapshot = {
      rooms: Array.from(this.leaderRooms.values()).sort((a, b) => {
        // 可加入的房間（等待中／剛結束）優先排在前面！
        if (a.joinable !== b.joinable) return a.joinable ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      }),
      chat: this.leaderChat.map((m) => ({ ...m })),
      leaderboard: this.leaderLeaderboard.map((e) => ({ ...e })),
      dateKey: this.dateKey,
      onlineCount: 1 + this.memberConns.size,
    };
    this.lastSnapshot = snapshot;
    this.onSnapshot(snapshot);

    const wire: HubWireMessage = { type: 'hub_state', hub: snapshot };
    for (const conn of this.memberConns.values()) {
      if (conn.open) {
        try {
          conn.send(wire);
        } catch {
          // ignore
        }
      }
    }
  }
}
