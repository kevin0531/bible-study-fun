import type {
  DailyLeaderboardEntry,
  LeaderboardCategory,
  MiniGameId,
  RoomSnapshot,
} from './protocol.ts';
import { sanitizeCharacterId, sanitizeName } from './sanitize.ts';

export const MAX_DAILY_SCORE = 9999;
export const MAX_MINIGAME_DAILY_SCORE = 6000;
export const DAILY_LEADERBOARD_TOP_LIMIT = 6;

const GAME_LABEL_MAP: Record<MiniGameId, string> = {
  'trait-link-match': '人物特徵連連看',
  'bible-memory-flip': '聖經記憶翻翻樂',
  'ark-builders': '同心建方舟',
  'bible-jigsaw-5x5': '聖經人物 5×5 拼圖賽',
  'bible-map-pin': '聖經地圖指指看',
  'galilee-fishing': '加利利湖釣魚趣',
  'bible-treasure-hunt': '聖經寶物尋寶趣',
  'loaves-fishes-relay': '五餅二魚分享接力',
  'dove-verse-builder': '飛鴿傳書拼金句',
  'bible-family-links': '聖經親友關係網',
  'clue-kart-rally': '剝洋蔥線索競速',
  'scroll-rush-sorter': '66 卷經書快分類',
  'timeline-express': '聖經故事排排站',
};

const ALLOWED_SOURCE_IDS = new Set<string>([
  'board',
  'trait-link-match',
  'bible-memory-flip',
  'ark-builders',
  'bible-jigsaw-5x5',
  'bible-map-pin',
  'galilee-fishing',
  'bible-treasure-hunt',
  'loaves-fishes-relay',
  'dove-verse-builder',
  'bible-family-links',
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

/**
 * 隱私安全的單向雜湊（雙重 32-bit FNV-1a），只用來辨識是否同 IP／同裝置，
 * 絕不保存或公開使用者的原始 IP 位址。
 */
export function hashClientKey(raw: string, prefix: 'ip' | 'dev' = 'ip'): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const salted = `bsp-jw-v1:${prefix}:${cleaned}`;
  for (let i = 0; i < salted.length; i++) {
    const code = salted.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${prefix}_${hex1}${hex2}`;
}

export function sanitizeIpHash(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().toLowerCase();
  return /^(ip|dev)_[a-f0-9]{8,24}$/.test(trimmed) ? trimmed : undefined;
}

export function sanitizeLeaderboardEntry(
  raw: unknown,
  todayKey: string,
): DailyLeaderboardEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.dateKey !== todayKey) return null;

  const sourceId =
    typeof obj.sourceId === 'string' && ALLOWED_SOURCE_IDS.has(obj.sourceId)
      ? obj.sourceId
      : 'trait-link-match';

  const category: LeaderboardCategory = sourceId === 'board' ? 'board' : 'minigame';
  const maxAllowed = category === 'board' ? MAX_DAILY_SCORE : MAX_MINIGAME_DAILY_SCORE;

  const rawScore = Number(obj.score);
  if (!Number.isFinite(rawScore)) return null;
  const score = Math.min(maxAllowed, Math.floor(rawScore));
  if (score <= 0) return null;

  const sourceLabel =
    category === 'board'
      ? '聖光旅途大富翁'
      : GAME_LABEL_MAP[sourceId as MiniGameId] ?? '聖經小遊戲';

  const playerName = sanitizeName(obj.playerName, '考查班旅人');
  const characterId = sanitizeCharacterId(obj.characterId, 'moses');
  const ts = typeof obj.ts === 'number' && Number.isFinite(obj.ts) ? obj.ts : Date.now();
  const ipHash = sanitizeIpHash(obj.ipHash);
  const id =
    typeof obj.id === 'string' && obj.id.length > 0 && obj.id.length <= 64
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
    ipHash,
    ts,
  };
}

/**
 * 依分數高到低排序，並強制「同名字」或「同 IP」只保留最高分 1 筆！
 * - 優先保留帶有真實 ip_ 雜湊的同分紀錄，確保跨裝置／同網路去重準確。
 */
export function dedupeByNameAndIp(entries: DailyLeaderboardEntry[]): DailyLeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aHasRealIp = a.ipHash?.startsWith('ip_') ? 1 : 0;
    const bHasRealIp = b.ipHash?.startsWith('ip_') ? 1 : 0;
    if (bHasRealIp !== aHasRealIp) return bHasRealIp - aHasRealIp;
    return a.ts - b.ts;
  });

  const seenNames = new Set<string>();
  const seenIps = new Set<string>();
  const result: DailyLeaderboardEntry[] = [];

  for (const entry of sorted) {
    const nameKey = entry.playerName.trim().toLowerCase();
    const ipKey = entry.ipHash;
    if (seenNames.has(nameKey)) continue;
    if (ipKey && seenIps.has(ipKey)) continue;

    seenNames.add(nameKey);
    if (ipKey) seenIps.add(ipKey);
    result.push(entry);
  }

  return result;
}

/**
 * 合併當日高分紀錄：
 * - 自動濾除昨日過期紀錄
 * - 在每個類別（大富翁／小遊戲）內先按「同名字或同 IP 只留最高分 1 筆」去重，
 *   保留足夠資料供全榜與分類分頁切換，並避免洗版
 */
export function mergeDailyLeaderboard(
  existing: DailyLeaderboardEntry[],
  incoming: unknown[],
  todayKey: string,
  maxStored = 30,
): DailyLeaderboardEntry[] {
  const valid: DailyLeaderboardEntry[] = [];

  for (const item of existing) {
    const clean = sanitizeLeaderboardEntry(item, todayKey);
    if (clean) valid.push(clean);
  }
  for (const item of incoming) {
    const clean = sanitizeLeaderboardEntry(item, todayKey);
    if (clean) valid.push(clean);
  }

  // 先各自依類別做同名字／同 IP 去重，讓切換「大富翁」與「小遊戲」分頁時都能準確顯示該類別前 6 名
  const boardClean = dedupeByNameAndIp(valid.filter((e) => e.category === 'board')).slice(0, 15);
  const miniClean = dedupeByNameAndIp(valid.filter((e) => e.category === 'minigame')).slice(0, 15);

  return [...boardClean, ...miniClean]
    .sort((a, b) => b.score - a.score || a.ts - b.ts)
    .slice(0, maxStored);
}

/** 依類別篩選、嚴格執行「同名字或同 IP 僅保留最高分 1 筆」，並回傳今日 TOP 6 */
export function getTopSixLeaderboard(
  entries: DailyLeaderboardEntry[],
  todayKey: string,
  filter: 'all' | LeaderboardCategory = 'all',
): DailyLeaderboardEntry[] {
  const filtered = entries.filter(
    (e) => e.dateKey === todayKey && (filter === 'all' || e.category === filter),
  );
  return dedupeByNameAndIp(filtered).slice(0, DAILY_LEADERBOARD_TOP_LIMIT);
}

/** 從已結算的房間狀態自動萃取出所有真人玩家的今日成績（排除電腦 AI） */
export function buildLeaderboardEntriesFromRoom(
  room: RoomSnapshot,
  todayKey: string,
  nowTs: number = Date.now(),
  playerIpHashes?: Record<string, string | undefined>,
): DailyLeaderboardEntry[] {
  const entries: DailyLeaderboardEntry[] = [];

  if (room.phase === 'party_finished') {
    for (const p of room.players) {
      if (p.isBot) continue;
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
        ipHash: sanitizeIpHash(playerIpHashes?.[p.id]),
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
        ipHash: sanitizeIpHash(playerIpHashes?.[r.playerId]),
        ts: nowTs,
      });
    }
  }

  return entries;
}
