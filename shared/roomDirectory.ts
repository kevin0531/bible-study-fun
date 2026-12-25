import type {
  DirectoryRoomStatus,
  MiniGameId,
  RoomDirectoryItem,
  RoomSnapshot,
} from './protocol.ts';
import { MATCH_FORMAT_META, isTeamFormat } from './teamUtils.ts';

const GAME_SHORT_LABEL: Record<MiniGameId, string> = {
  'trait-link-match': '特徵連連看',
  'bible-memory-flip': '記憶翻翻樂',
  'ark-builders': '同心建方舟',
  'bible-jigsaw-5x5': '5×5 拼圖賽',
  'bible-map-pin': '地圖指指看',
  'galilee-fishing': '加利利釣魚',
  'bible-treasure-hunt': '寶物尋寶趣',
  'loaves-fishes-relay': '五餅二魚',
  'dove-verse-builder': '飛鴿拼金句',
  'bible-family-links': '親友關係網',
  'clue-kart-rally': '線索競速',
  'scroll-rush-sorter': '66 卷快分類',
  'timeline-express': '故事排排站',
};

/**
 * 將 RoomSnapshot 精煉為大廳即時看板用的狀態項目（包含是否已結束可立即選角加入）
 */
export function buildRoomDirectoryItem(room: RoomSnapshot): RoomDirectoryItem {
  const host = room.players.find((p) => p.id === room.hostId) ?? room.players[0];
  const gameName = GAME_SHORT_LABEL[room.selectedGameId] ?? '聖經小遊戲';

  let status: DirectoryRoomStatus = 'waiting';
  let statusLabel = '等待加入中';
  let joinable = true;

  const teamPrefix = isTeamFormat(room.matchFormat)
    ? `${MATCH_FORMAT_META[room.matchFormat].shortLabel}・`
    : '';

  if (room.phase === 'lobby') {
    status = 'waiting';
    statusLabel =
      room.mode === 'board'
        ? `等待開桌・${teamPrefix}大富翁（${room.board.maxRounds} 回合）`
        : `等待開始・${teamPrefix}${gameName}`;
    joinable = true;
  } else if (
    room.phase === 'party_finished' ||
    (room.mode === 'freeplay' && room.phase === 'minigame_results')
  ) {
    status = 'finished';
    statusLabel = '本局已結束・開放選角加入下一局';
    joinable = true;
  } else {
    status = 'playing';
    statusLabel =
      room.mode === 'board'
        ? `遊戲中・${teamPrefix}大富翁第 ${room.board.currentRound}/${room.board.maxRounds} 回合`
        : `遊戲進行中・${teamPrefix}${gameName}`;
    joinable = false;
  }

  // 若滿 8 位真人（無 AI 可替換）則標記已滿
  const humanCount = room.players.filter((p) => !p.isBot).length;
  if (humanCount >= 8) {
    joinable = false;
    statusLabel = '房間已滿（8/8 人）';
  }

  return {
    code: room.code,
    hostName: host?.name ?? '房主',
    hostCharacterId: host?.characterId ?? 'moses',
    mode: room.mode,
    matchFormat: room.matchFormat,
    selectedGameId: room.selectedGameId,
    phase: room.phase,
    status,
    statusLabel,
    playerCount: room.players.length,
    maxPlayers: 8,
    joinable,
    updatedAt: Date.now(),
  };
}
