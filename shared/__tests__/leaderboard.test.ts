import { describe, expect, it } from 'vitest';
import {
  buildLeaderboardEntriesFromRoom,
  getTodayDateKey,
  getTopSixLeaderboard,
  hashClientKey,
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
    sourceId: 'ark-builders',
    sourceLabel: '同心建方舟',
    ipHash: hashClientKey(`10.0.0.${Math.floor(Math.random() * 250)}`, 'ip'),
    ts: 1700000000000,
    ...overrides,
  };
}

describe('Daily TOP 6 Leaderboard with Name & IP Deduplication', () => {
  it('purges yesterday entries automatically on daily rollover', () => {
    const yesterday = makeEntry({ dateKey: '2026-12-23', playerName: '舊紀錄', score: 999 });
    const today = makeEntry({ dateKey: '2026-12-24', playerName: '今天冠軍', score: 450 });

    const merged = mergeDailyLeaderboard([yesterday], [today], '2026-12-24');
    expect(merged).toHaveLength(1);
    expect(merged[0].playerName).toBe('今天冠軍');
  });

  it('caps the board strictly at TOP 6 sorted descending', () => {
    const entries: DailyLeaderboardEntry[] = [];
    for (let i = 1; i <= 10; i++) {
      entries.push(
        makeEntry({
          playerName: `玩家${i}`,
          ipHash: hashClientKey(`192.168.1.${i}`, 'ip'),
          score: i * 100,
          ts: 1700000000000 + i * 1000,
        }),
      );
    }

    const merged = mergeDailyLeaderboard([], entries, '2026-12-24');
    const top6 = getTopSixLeaderboard(merged, '2026-12-24', 'all');

    expect(top6).toHaveLength(6);
    expect(top6[0].playerName).toBe('玩家10');
    expect(top6[0].score).toBe(1000);
    expect(top6[5].playerName).toBe('玩家5');
    expect(top6[5].score).toBe(500);
  });

  it('keeps only the single highest score when same playerName OR same IP appears across games', () => {
    const sharedIp = hashClientKey('203.0.113.42', 'ip');
    const otherIpA = hashClientKey('203.0.113.88', 'ip');
    const otherIpB = hashClientKey('203.0.113.99', 'ip');

    const entries = [
      // 同名字跨不同遊戲＆不同 IP：只留 1,650 分那筆
      makeEntry({
        playerName: '小凱',
        ipHash: otherIpA,
        sourceId: 'ark-builders',
        score: 1650,
      }),
      makeEntry({
        playerName: '小凱',
        ipHash: otherIpB,
        sourceId: 'bible-memory-flip',
        score: 1200,
      }),
      makeEntry({
        playerName: '小凱',
        ipHash: otherIpA,
        category: 'board',
        sourceId: 'board',
        score: 980,
      }),
      // 不同名字但同一個 IP：只留分數最高的「智（1,800）」
      makeEntry({
        playerName: '智',
        ipHash: sharedIp,
        sourceId: 'clue-kart-rally',
        score: 1800,
      }),
      makeEntry({
        playerName: '分身小明',
        ipHash: sharedIp,
        sourceId: 'ark-builders',
        score: 1500,
      }),
      // 獨立玩家（不同名字＆不同 IP）
      makeEntry({
        playerName: '美玲',
        ipHash: hashClientKey('198.51.100.7', 'ip'),
        sourceId: 'timeline-express',
        score: 1300,
      }),
    ];

    const merged = mergeDailyLeaderboard([], entries, '2026-12-24');
    const top6 = getTopSixLeaderboard(merged, '2026-12-24', 'all');

    expect(top6).toHaveLength(3);
    expect(top6.map((e) => `${e.playerName}:${e.score}`)).toEqual([
      '智:1800',
      '小凱:1650',
      '美玲:1300',
    ]);
  });

  it('extracts human-only scores from Ark Builders with stamped IP hash', () => {
    const todayKey = getTodayDateKey(new Date(2026, 11, 24, 10, 0, 0));
    expect(todayKey).toBe('2026-12-24');
    const ipHash = hashClientKey('203.0.113.10', 'ip');

    const miniRoom = {
      code: 'ARK1',
      mode: 'freeplay',
      phase: 'minigame_results',
      hostId: 'p1',
      selectedGameId: 'ark-builders',
      players: [
        { id: 'p1', name: '挪亞小隊', characterId: 'noah', isBot: false },
        { id: 'bot1', name: '電腦路得', characterId: 'ruth', isBot: true },
      ],
      activeMiniGame: {
        gameId: 'ark-builders',
        seed: 777,
        durationSec: 50,
        remainingSec: 12,
        rankings: [
          { playerId: 'bot1', name: '電腦路得', characterId: 'ruth', score: 900, rank: 1, dustEarned: 5 },
          { playerId: 'p1', name: '挪亞小隊', characterId: 'noah', score: 1480, rank: 2, dustEarned: 4 },
        ],
      },
    } as unknown as RoomSnapshot;

    const extracted = buildLeaderboardEntriesFromRoom(miniRoom, todayKey, 1700000000000, {
      p1: ipHash,
    });
    expect(extracted).toHaveLength(1);
    expect(extracted[0].playerName).toBe('挪亞小隊');
    expect(extracted[0].score).toBe(1480);
    expect(extracted[0].sourceLabel).toBe('同心建方舟');
    expect(extracted[0].ipHash).toBe(ipHash);
  });

  it('clamps minigame leaderboard entries at 6000 while allowing board scores up to 9999', () => {
    const forgedMini = makeEntry({
      playerName: '異常高分',
      sourceId: 'ark-builders',
      category: 'minigame',
      score: 999999,
    });
    const legitBoard = makeEntry({
      playerName: '大富翁王',
      sourceId: 'board',
      category: 'board',
      score: 8500,
    });

    const merged = mergeDailyLeaderboard([], [forgedMini, legitBoard], '2026-12-24');
    const top6 = getTopSixLeaderboard(merged, '2026-12-24', 'all');
    expect(top6.find((e) => e.playerName === '異常高分')?.score).toBe(6000);
    expect(top6.find((e) => e.playerName === '大富翁王')?.score).toBe(8500);
  });
});
