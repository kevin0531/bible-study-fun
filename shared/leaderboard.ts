import type {
  DailyLeaderboardEntry,
  LeaderboardCategory,
  MiniGameId,
  RoomSnapshot,
} from './protocol.ts';
import { sanitizeCharacterId, sanitizeName } from './sanitize.ts';

export const MAX_DAILY_SCORE = 9999;

const GAME_LABEL_MAP: Record<MiniGameId, string> = {
  'trait-link-match': '人物特徵連連看',
  'bible-memory-flip': '聖經記憶翻翻樂',
  'ark-builders': '同心建方舟',
  'clue-kart-rally': '剝洋蔥線索競速',
  'scroll-rush-sorter': '66 卷經書快分類',
  'timeline-express': '聖經故事排排站',
};

const ALLOWED_SOURCE_IDS = new Set<string>([
  'board',
  'trait-link-match',
  'bible-memory-flip',
  'ark-builders',
  'clue-kart-rally',
  'scroll-rush-sorter',
  'timeline-express',
]);

/** 取得本地日曆日期鍵（YYYY-MM-DD），跨午夜 00:00 自動換日重置 */
export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateKeyLabel(dateKey: string): string {
  return dateKey.replace(/-/g, '/');
}

export function sanitizeLeaderboardEntry(
  raw: unknown,
  todayKey: string,
): DailyLeaderboardEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.dateKey !== todayKey) return null;

  const rawScore = Number(obj.score);
  if (!Number.isFinite(rawScore)) return null;
  const score = Math.min(MAX_DAILY_SCORE, Math.floor(rawScore));
  if (score <= 0) return null;

  const sourceId = typeof obj.sourceId === 'string' && ALLOWED_SOURCE_IDS.has(obj.sourceId)
    ? obj.sourceId
    : 'trait-link-match';

  const category: LeaderboardCategory = sourceId === 'board' ? 'board' : 'minigame';
  const sourceLabel =
    category === 'board'
      ? '聖光旅途大富翁'
      : GAME_LABEL_MAP[sourceId as MiniGameId] ?? '聖經小遊戲';

  const playerName = sanitizeName(obj.playerName, '考查班旅人');
  const characterId = sanitizeCharacterId(obj.characterId, 'moses');
  const ts = typeof obj.ts === 'number' && Number.isFinite(obj.ts) ? obj.ts : Date.now();
  const id =
    typeof obj.id === 'string' && obj.id.length > 0 && obj.id.length <= 48
      ? obj.id
      : `lb_${todayKey}_${playerName}_${sourceId}`;

  return {
    id,
    dateKey: todayKey,
    playerName,
    characterId,
    score,
    category,
    sourceId,
    sourceLabel,
    ts,
  };
}

/**
 * 合併當日高分紀錄：
 * - 自動濾除昨日過期紀錄
 * - 同一位玩家在同一款模式／遊戲內只保留今日最高分（破紀錄自動刷新，避免單人洗版）
 * - 依分數由高到低排序（同分先達成者在前）
 */
export function mergeDailyLeaderboard(
  existing: DailyLeaderboardEntry[],
  incoming: unknown[],
  todayKey: string,
  maxStored = 40,
): DailyLeaderboardEntry[] {
  const bestByKey = new Map<string, DailyLeaderboardEntry>();

  const consider = (raw: unknown) => {
    const clean = sanitizeLeaderboardEntry(raw, todayKey);
    if (!clean) return;
    const dedupeKey = `${clean.playerName.trim().toLowerCase()}::${clean.sourceId}`;
    const prev = bestByKey.get(dedupeKey);
    if (!prev || clean.score > prev.score || (clean.score === prev.score && clean.ts < prev.ts)) {
      bestByKey.set(dedupeKey, clean);
    }
  };

  for (const item of existing) consider(item);
  for (const item of incoming) consider(item);

  return Array.from(bestByKey.values())
    .sort((a, b) => b.score - a.score || a.ts - b.ts)
    .slice(0, maxStored);
}

/** 依類別篩選並回傳今日前 10 名 */
export function getTopTenLeaderboard(
  entries: DailyLeaderboardEntry[],
  todayKey: string,
  filter: 'all' | LeaderboardCategory = 'all',
): DailyLeaderboardEntry[] {
  return entries
    .filter((e) => e.dateKey === todayKey && (filter === 'all' || e.category === filter))
    .sort((a, b) => b.score - a.score || a.ts - b.ts)
    .slice(0, 10);
}

/** 從已結算的房間狀態自動萃取出所有真人玩家的今日成績（排除電腦 AI） */
export function buildLeaderboardEntriesFromRoom(
  room: RoomSnapshot,
  todayKey: string,
  nowTs: number = Date.now(),
): DailyLeaderboardEntry[] {
  const entries: DailyLeaderboardEntry[] = [];

  if (room.phase === 'party_finished') {
    for (const p of room.players) {
      if (p.isBot) continue;
      // 聖光旅途大富翁總積分 = 小遊戲累積分 + 聖光之星 × 120 + 星塵 × 5
      const score = Math.min(
        MAX_DAILY_SCORE,
        Math.floor(p.totalMiniGameScore + p.stars * 120 + p.dust * 5),
      );
      if (score <= 0) continue;
      entries.push({
        id: `lb_${todayKey}_${p.id}_board_${nowTs}`,
        dateKey: todayKey,
        playerName: sanitizeName(p.name, '考查班旅人'),
        characterId: p.characterId,
        score,
        category: 'board',
        sourceId: 'board',
        sourceLabel: '聖光旅途大富翁',
        ts: nowTs,
      });
    }
    return entries;
  }

  if (room.phase === 'minigame_results' && room.activeMiniGame) {
    const botIds = new Set(room.players.filter((p) => p.isBot).map((p) => p.id));
    const gameId = room.activeMiniGame.gameId;
    const sourceLabel = GAME_LABEL_MAP[gameId] ?? '聖經小遊戲';

    for (const r of room.activeMiniGame.rankings) {
      if (botIds.has(r.playerId)) continue;
      const score = Math.min(MAX_DAILY_SCORE, Math.floor(r.score));
      if (score <= 0) continue;
      entries.push({
        id: `lb_${todayKey}_${r.playerId}_${gameId}_${nowTs}`,
        dateKey: todayKey,
        playerName: sanitizeName(r.name, '考查班旅人'),
        characterId: r.characterId,
        score,
        category: 'minigame',
        sourceId: gameId,
        sourceLabel,
        ts: nowTs,
      });
    }
  }

  return entries;
}
