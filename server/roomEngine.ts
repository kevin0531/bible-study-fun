import type http from 'node:http';
import os from 'node:os';
import { WebSocketServer, WebSocket } from 'ws';
import { PartyRoomCore } from '../shared/partyEngine.ts';
import type { ClientMessage, ServerMessage } from '../shared/protocol.ts';
import { sanitizeRoomCode } from '../shared/sanitize.ts';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 120;
const MAX_MSGS_PER_SECOND = 35;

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
  const socketRates = new WeakMap<WebSocket, RateBucket>();

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16384,
  });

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
  }

  wss.on('connection', (ws) => {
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
        if (msg.type === 'create_room') {
          if (rooms.size >= MAX_ROOMS && !socketToSession.has(ws)) {
            safeSend(ws, {
              type: 'error',
              message: '目前考查班房間已達伺服器上限，請稍後再試！',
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
            { mode: msg.mode, selectedGameId: msg.selectedGameId, maxRounds: msg.maxRounds },
            {
              onBroadcast: (serverMsg) => {
                for (const sock of sockets.values()) {
                  safeSend(sock, serverMsg);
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
      detachSocket(ws);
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
