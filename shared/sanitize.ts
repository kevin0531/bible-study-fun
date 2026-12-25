import { CHARACTER_IDS, CharacterId } from '../src/data/characters.ts';
import {
  BOARD_ROUND_OPTIONS,
  BoardRoundCount,
  MATCH_FORMAT_OPTIONS,
  MatchFormat,
  MINI_GAME_IDS,
  MiniGameId,
  PartyMode,
  TeamId,
} from './protocol.ts';

const ROOM_CODE_RE = /^[A-Z0-9]{4,6}$/;

export function sanitizeName(raw: unknown, fallback = '星光旅人'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, 14);
  return cleaned || fallback;
}

export function sanitizeCharacterId(raw: unknown, fallback: CharacterId = 'moses'): CharacterId {
  if (typeof raw === 'string' && CHARACTER_IDS.includes(raw as CharacterId)) {
    return raw as CharacterId;
  }
  return fallback;
}

export function sanitizeMiniGameId(
  raw: unknown,
  fallback: MiniGameId = 'trait-link-match',
): MiniGameId {
  if (typeof raw === 'string' && MINI_GAME_IDS.includes(raw as MiniGameId)) {
    return raw as MiniGameId;
  }
  return fallback;
}

export function sanitizePartyMode(raw: unknown): PartyMode {
  return raw === 'freeplay' ? 'freeplay' : 'board';
}

export function sanitizeMatchFormat(raw: unknown): MatchFormat {
  if (typeof raw === 'string' && MATCH_FORMAT_OPTIONS.includes(raw as MatchFormat)) {
    return raw as MatchFormat;
  }
  return 'ffa';
}

export function sanitizeTeamId(raw: unknown, fallback: TeamId = 'blue'): TeamId {
  if (raw === 'blue' || raw === 'gold') return raw;
  return fallback;
}

export function sanitizeBoardRounds(raw: unknown): BoardRoundCount {
  const n = Number(raw);
  if (BOARD_ROUND_OPTIONS.includes(n as BoardRoundCount)) {
    return n as BoardRoundCount;
  }
  return 3;
}

export function sanitizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toUpperCase();
  return ROOM_CODE_RE.test(code) ? code : null;
}

export function clampScore(raw: unknown, max = 50000): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(max, Math.round(n)));
}

export function clampProgress(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function sanitizeChatText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : null;
}
