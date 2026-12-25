import type http from 'node:http';
import os from 'node:os';
import { WebSocketServer, WebSocket } from 'ws';
import {
  buildLeaderboardEntriesFromRoom,
  getTodayDateKey,
  hashClientKey,
  mergeDailyLeaderboard,
} from '../shared/leaderboard.ts';
import { PartyRoomCore } from '../shared/partyEngine.ts';
import {
  type ClientMessage,
  type DailyLeaderboardEntry,
  type HubChatMessage,
  type HubSnapshot,
  MAX_ACTIVE_ROOMS,
  type ServerMessage,
} from '../shared/protocol.ts';
import { buildRoomDirectoryItem } from '../shared/roomDirectory.ts';
import {
  sanitizeCharacterId,
  sanitizeChatText,
  sanitizeName,
  sanitizeRoomCode,
} from '../shared/sanitize.ts';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = MAX_ACTIVE_ROOMS;
const MAX_MSGS_PER_SECOND = 35;
const HUB_CHAT_COOLDOWN_MS = 600;
const HUB_SCORE_COOLDOWN_MS = 1800;
const MAX_HUB_CHAT = 60;

function generateRoomCode(existing: Set<string>): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `JW${Math.floor(10 + Math.random() * 89)}`;
}

function uid(): string {
  return `pl_${Math.random().toString(36).slice(2, 10)}`;
}

function getLocalLanIps(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

interface RoomSlot {
  core: PartyRoomCore;
  sockets: Map<string, WebSocket>;
}

interface RateBucket {
  windowStart: number;
  count: number;
}

export function attachPartyMultiplayer(httpServer: http.Server) {
  const rooms = new Map<string, RoomSlot>();
  const socketToSession = new Map<WebSocket, { roomCode: string; playerId: string }>();
  const hubSubscribers = new Set<WebSocket>();
  const socketRates = new WeakMap<WebSocket, RateBucket>();
  const hubChatLastAt = new WeakMap<WebSocket, number>();
  const hubScoreLastAt = new WeakMap<WebSocket, number>();
  const socketIpHash = new WeakMap<WebSocket, string>();
  let hubChat: HubChatMessage[] = [];
  let hubDateKey = getTodayDateKey();
  let hubLeaderboard: DailyLeaderboardEntry[] = [];

  function extractReqIpHash(req: http.IncomingMessage): string {
    const xff = req.headers['x-forwarded-for'];
    const rawIp =
      typeof xff === 'string'
        ? xff.split(',')[0]?.trim() || ''
        : Array.isArray(xff)
          ? xff[0]?.split(',')[0]?.trim() || ''
          : req.socket.remoteAddress || '';
    return hashClientKey(rawIp || 'local', 'ip');
  }

  function ensureFreshDate(): string {
    const today = getTodayDateKey();
    if (today !== hubDateKey) {
      hubDateKey = today;
      hubLeaderboard = [];
    }
    return today;
  }

  function recordHubScores(entries: unknown[]): void {
    const today = ensureFreshDate();
    if (!Array.isArray(entries) || entries.length === 0) return;
    hubLeaderboard = mergeDailyLeaderboard(hubLeaderboard, entries, today);
  }

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16384,
  });

  function buildHubSnapshot(): HubSnapshot {
    const today = ensureFreshDate();
    const list = Array.from(rooms.values())
      .map((slot) => buildRoomDirectoryItem(slot.core.getSnapshot()))
      .filter((item) => item.code !== 'SOLO');
    return {
      rooms: list,
      chat: hubChat.map((m) => ({ ...m })),
      leaderboard: hubLeaderboard.map((e) => ({ ...e })),
      dateKey: today,
      onlineCount: Math.max(1, wss.clients.size),
    };
  }

  function broadcastHubState(): void {
    const msg: ServerMessage = { type: 'hub_state', hub: buildHubSnapshot() };
    for (const sock of hubSubscribers) {
      safeSend(sock, msg);
    }
  }

  httpServer.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname !== '/ws') return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  function safeSend(ws: WebSocket | undefined, msg: ServerMessage): void {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(msg));
      } catch {
        // ignore broken socket write
      }
    }
  }

  function allowSocketMessage(ws: WebSocket): boolean {
    const now = Date.now();
    const bucket = socketRates.get(ws);
    if (!bucket || now - bucket.windowStart >= 1000) {
      socketRates.set(ws, { windowStart: now, count: 1 });
      return true;
    }
    bucket.count += 1;
    return bucket.count <= MAX_MSGS_PER_SECOND;
  }

  function detachSocket(ws: WebSocket): void {
    const session = socketToSession.get(ws);
    if (!session) return;
    socketToSession.delete(ws);
    const slot = rooms.get(session.roomCode);
    if (!slot) return;
    slot.sockets.delete(session.playerId);
    const empty = slot.core.removePlayer(session.playerId);
    if (empty) {
      slot.core.dispose();
      rooms.delete(session.roomCode);
    }
    broadcastHubState();
  }

  wss.on('connection', (ws, req) => {
    socketIpHash.set(ws, extractReqIpHash(req));
    ws.on('message', (raw) => {
      if (!allowSocketMessage(ws)) return;

      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

      try {
        if (msg.type === 'hub_subscribe') {
          hubSubscribers.add(ws);
          broadcastHubState();
          return;
        }

        if (msg.type === 'hub_send_chat') {
          const text = sanitizeChatText(msg.text);
          if (!text) return;
          const now = Date.now();
          if (now - (hubChatLastAt.get(ws) ?? 0) < HUB_CHAT_COOLDOWN_MS) return;
          hubChatLastAt.set(ws, now);
          const entry: HubChatMessage = {
            id: `hchat_${Math.random().toString(36).slice(2, 9)}`,
            ts: now,
            senderName: sanitizeName(msg.senderName, '考查班訪客'),
            characterId: msg.characterId ? sanitizeCharacterId(msg.characterId, 'moses') : undefined,
            text,
          };
          hubChat = [...hubChat, entry].slice(-MAX_HUB_CHAT);
          broadcastHubState();
          return;
        }

        if (msg.type === 'hub_submit_scores') {
          if (Array.isArray(msg.entries) && msg.entries.length > 0) {
            const now = Date.now();
            if (now - (hubScoreLastAt.get(ws) ?? 0) < HUB_SCORE_COOLDOWN_MS) return;
            hubScoreLastAt.set(ws, now);
            const clientIp = socketIpHash.get(ws);
            // 安全防偽：強制由伺服器寫入真實 clientIp 雜湊，防止客戶端偽造隨機 ipHash 繞過同 IP 去重
            const stamped = msg.entries.slice(0, 8).map((entry) => ({
              ...entry,
              ipHash: clientIp,
            }));
            recordHubScores(stamped);
            broadcastHubState();
          }
          return;
        }

        if (msg.type === 'create_room') {
          if (rooms.size >= MAX_ROOMS && !socketToSession.has(ws)) {
            safeSend(ws, {
              type: 'error',
              message: `目前已達公開房間上限（${MAX_ROOMS} 間），請先加入現有房間或稍後再開新房！`,
            });
            return;
          }
          detachSocket(ws);
          const code = generateRoomCode(new Set(rooms.keys()));
          const playerId = uid();
          const sockets = new Map<string, WebSocket>([[playerId, ws]]);
          const rawPlayer =
            msg.player && typeof msg.player === 'object' ? msg.player : ({} as Record<string, unknown>);

          const core = new PartyRoomCore(
            code,
            {
              id: playerId,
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
                for (const sock of sockets.values()) {
                  safeSend(sock, serverMsg);
                }
                if (serverMsg.type === 'room_state') {
                  if (
                    serverMsg.room.phase === 'minigame_results' ||
                    serverMsg.room.phase === 'party_finished'
                  ) {
                    const today = ensureFreshDate();
                    const ipMap: Record<string, string | undefined> = {};
                    for (const [pid, sock] of sockets.entries()) {
                      ipMap[pid] = socketIpHash.get(sock);
                    }
                    const fresh = buildLeaderboardEntriesFromRoom(
                      serverMsg.room,
                      today,
                      Date.now(),
                      ipMap,
                    );
                    if (fresh.length > 0) {
                      recordHubScores(fresh);
                    }
                  }
                  broadcastHubState();
                }
              },
              onSendTo: (targetId, serverMsg) => {
                safeSend(sockets.get(targetId), serverMsg);
              },
            },
          );

          rooms.set(code, { core, sockets });
          socketToSession.set(ws, { roomCode: code, playerId });
          safeSend(ws, { type: 'welcome', playerId, room: core.getSnapshot() });
          broadcastHubState();
          return;
        }

        if (msg.type === 'join_room') {
          const code = sanitizeRoomCode(msg.code);
          if (!code) {
            safeSend(ws, { type: 'error', message: '房間代碼格式不正確（請輸入 4～6 碼英數）。' });
            return;
          }
          const slot = rooms.get(code);
          if (!slot) {
            safeSend(ws, { type: 'error', message: `找不到房間 ${code}，請確認代碼是否輸入正確！` });
            return;
          }
          detachSocket(ws);
          const playerId = uid();
          const rawPlayer =
            msg.player && typeof msg.player === 'object' ? msg.player : ({} as Record<string, unknown>);
          slot.sockets.set(playerId, ws);
          socketToSession.set(ws, { roomCode: code, playerId });
          const joined = slot.core.addGuest(playerId, rawPlayer.name, rawPlayer.characterId);
          if (!joined.ok) {
            slot.sockets.delete(playerId);
            socketToSession.delete(ws);
            safeSend(ws, { type: 'error', message: joined.message });
          }
          return;
        }

        if (msg.type === 'leave_room') {
          detachSocket(ws);
          return;
        }

        const session = socketToSession.get(ws);
        if (!session) return;
        const slot = rooms.get(session.roomCode);
        if (!slot) return;
        slot.core.handleAction(session.playerId, msg);
      } catch {
        safeSend(ws, { type: 'error', message: '訊息處理異常，請重新操作。' });
      }
    });

    ws.on('close', () => {
      hubSubscribers.delete(ws);
      detachSocket(ws);
      broadcastHubState();
    });
  });

  function handleApi(req: http.IncomingMessage, res: http.ServerResponse): boolean {
    if (req.url === '/api/network') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ips: getLocalLanIps(), activeRooms: rooms.size }));
      return true;
    }
    if (req.url === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, activeRooms: rooms.size }));
      return true;
    }
    return false;
  }

  return { wss, handleApi };
}
