import { PartyRoomCore } from '../../shared/partyEngine';
import type { ClientMessage, ServerMessage } from '../../shared/protocol';
import { P2pPartyEngine } from './p2pRoomHost';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';
export type TransportMode = 'local' | 'ws' | 'p2p';

/**
 * 統一傳輸層：
 * - 單人離線模式直接用本機 PartyRoomCore（零延遲、無網路也能完整遊玩桌遊與 5 款小遊戲！）
 * - 多人模式在開發機用 WebSocket (/ws)，靜態託管（GitHub Pages）自動切 WebRTC P2P！
 */
export class PartyTransportClient {
  private ws: WebSocket | null = null;
  private p2p: P2pPartyEngine | null = null;
  private localCore: PartyRoomCore | null = null;
  private localPlayerId = 'solo_player';
  private mode: TransportMode;
  private pendingQueue: ClientMessage[] = [];
  private onMessage: (msg: ServerMessage) => void;
  private onStatus: (status: ConnectionStatus) => void;

  constructor(
    onMessage: (msg: ServerMessage) => void,
    onStatus: (status: ConnectionStatus) => void,
  ) {
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    const customWs = import.meta.env.VITE_WS_URL as string | undefined;
    this.mode = import.meta.env.DEV || Boolean(customWs) ? 'ws' : 'p2p';
  }

  public getMode(): TransportMode {
    return this.mode;
  }

  /** 啟動純本機單人派對（桌遊或任一小遊戲，立即秒開不需連線） */
  public startLocalSolo(msg: Extract<ClientMessage, { type: 'create_room' }>, withBots: boolean): void {
    this.disconnect();
    this.mode = 'local';
    this.localPlayerId = `solo_${Math.random().toString(36).slice(2, 8)}`;
    this.localCore = new PartyRoomCore(
      'SOLO',
      {
        id: this.localPlayerId,
        name: msg.player.name,
        characterId: msg.player.characterId,
      },
      {
        mode: msg.mode,
        matchFormat: msg.matchFormat,
        selectedGameId: msg.selectedGameId,
        maxRounds: msg.maxRounds,
      },
      {
        onBroadcast: (serverMsg) => this.onMessage(serverMsg),
        onSendTo: (targetId, serverMsg) => {
          if (targetId === this.localPlayerId) this.onMessage(serverMsg);
        },
      },
    );
    this.onStatus('connected');
    this.onMessage({
      type: 'welcome',
      playerId: this.localPlayerId,
      room: this.localCore.getSnapshot(),
    });
    if (withBots) {
      this.localCore.handleAction(this.localPlayerId, { type: 'fill_bots' });
    }
    this.localCore.handleAction(this.localPlayerId, { type: 'start_party' });
  }

  public useMultiplayerTransport(): void {
    if (this.localCore) {
      this.localCore.dispose();
      this.localCore = null;
    }
    const customWs = import.meta.env.VITE_WS_URL as string | undefined;
    this.mode = import.meta.env.DEV || Boolean(customWs) ? 'ws' : 'p2p';
  }

  public connect(): void {
    if (this.mode === 'local') return;
    if (this.mode === 'p2p') {
      if (!this.p2p) {
        this.p2p = new P2pPartyEngine(this.onMessage, this.onStatus);
      }
      return;
    }

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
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
      while (this.pendingQueue.length > 0 && ws.readyState === WebSocket.OPEN) {
        const next = this.pendingQueue.shift();
        if (next) ws.send(JSON.stringify(next));
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(String(event.data)) as ServerMessage;
        this.onMessage(data);
      } catch {
        // ignore
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
        this.onStatus('disconnected');
      }
    };

    ws.onerror = () => {
      if (this.ws === ws) {
        this.ws = null;
        this.mode = 'p2p';
        this.p2p = new P2pPartyEngine(this.onMessage, this.onStatus);
        const queued = [...this.pendingQueue];
        this.pendingQueue = [];
        for (const item of queued) {
          void this.p2p.send(item);
        }
      }
    };
  }

  public send(msg: ClientMessage): void {
    if (this.mode === 'local') {
      if (msg.type === 'leave_room') {
        this.disconnect();
        return;
      }
      this.localCore?.handleAction(this.localPlayerId, msg);
      return;
    }

    if (this.mode === 'p2p') {
      if (!this.p2p) {
        this.p2p = new P2pPartyEngine(this.onMessage, this.onStatus);
      }
      void this.p2p.send(msg);
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else {
      this.pendingQueue.push(msg);
      this.connect();
    }
  }

  public disconnect(): void {
    this.pendingQueue = [];
    if (this.localCore) {
      this.localCore.dispose();
      this.localCore = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.p2p) {
      this.p2p.disconnect();
      this.p2p = null;
    }
    this.onStatus('disconnected');
  }
}
