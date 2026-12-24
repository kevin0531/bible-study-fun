import { describe, expect, it } from 'vitest';
import {
  buildLeaderboardEntriesFromRoom,
  getTodayDateKey,
  getTopTenLeaderboard,
  mergeDailyLeaderboard,
} from '../leaderboard';
import type { DailyLeaderboardEntry, RoomSnapshot } from '../protocol';

function makeEntry(overrides: Partial<DailyLeaderboardEntry> = {}): DailyLeaderboardEntry {
  return {
    id: `lb_${Math.random().toString(36).slice(2, 8)}`,
    dateKey: '2026-12-24',
    playerName: '小凱',
    characterId: 'moses',
    score: 320,
    category: 'minigame',
    sourceId: 'bible-memory-flip',
    sourceLabel: '聖經記憶翻翻樂',
    ts: 1700000000000,
    ...overrides,
  };
}

describe('Daily Top 10 Leaderboard', () => {
  it('purges yesterday entries automatically on daily rollover', () => {
    const yesterday = makeEntry({ dateKey: '2026-12-23', playerName: '舊紀錄', score: 999 });
    const today = makeEntry({ dateKey: '2026-12-24', playerName: '今天冠軍', score: 450 });

    const merged = mergeDailyLeaderboard([yesterday], [today], '2026-12-24');
    expect(merged).toHaveLength(1);
    expect(merged[0].playerName).toBe('今天冠軍');
  });

  it('keeps personal best per player+game and returns strict Top 10 sorted descending', () => {
    const entries: DailyLeaderboardEntry[] = [];
    for (let i = 1; i <= 14; i++) {
      entries.push(
        makeEntry({
          playerName: `玩家${i}`,
          score: i * 50,
          ts: 1700000000000 + i * 1000,
        }),
      );
    }
    // Same player beats their own score in the same game
    entries.push(makeEntry({ playerName: '玩家1', score: 880, ts: 1700000099000 }));
    // Lower score by same player should NOT replace their personal best
    entries.push(makeEntry({ playerName: '玩家1', score: 100, ts: 1700000100000 }));

    const merged = mergeDailyLeaderboard([], entries, '2026-12-24');
    const top10 = getTopTenLeaderboard(merged, '2026-12-24', 'all');

    expect(top10).toHaveLength(10);
    expect(top10[0].playerName).toBe('玩家1');
    expect(top10[0].score).toBe(880);
    expect(top10[1].playerName).toBe('玩家14');
    expect(top10[1].score).toBe(700);
    expect(top10.filter((e) => e.playerName === '玩家1')).toHaveLength(1);
  });

  it('extracts human-only scores from finished minigame and board rooms', () => {
    const todayKey = getTodayDateKey(new Date(2026, 11, 24, 10, 0, 0));
    expect(todayKey).toBe('2026-12-24');

    const miniRoom = {
      code: 'ABCD',
      mode: 'freeplay',
      phase: 'minigame_results',
      hostId: 'p1',
      selectedGameId: 'bible-memory-flip',
      players: [
        { id: 'p1', name: '小凱', characterId: 'moses', isBot: false },
        { id: 'bot1', name: '電腦路得', characterId: 'ruth', isBot: true },
      ],
      activeMiniGame: {
        gameId: 'bible-memory-flip',
        seed: 123,
        durationSec: 45,
        remainingSec: 0,
        rankings: [
          { playerId: 'bot1', name: '電腦路得', characterId: 'ruth', score: 900, rank: 1, dustEarned: 5 },
          { playerId: 'p1', name: '小凱', characterId: 'moses', score: 420, rank: 2, dustEarned: 4 },
        ],
      },
    } as unknown as RoomSnapshot;

    const extracted = buildLeaderboardEntriesFromRoom(miniRoom, todayKey, 1700000000000);
    expect(extracted).toHaveLength(1);
    expect(extracted[0].playerName).toBe('小凱');
    expect(extracted[0].score).toBe(420);
    expect(extracted[0].sourceLabel).toBe('聖經記憶翻翻樂');
  });
});
