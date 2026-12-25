import { describe, expect, it } from 'vitest';
import { PartyRoomCore } from '../../../shared/partyEngine.ts';
import type { ServerMessage } from '../../../shared/protocol.ts';
import { buildRoomDirectoryItem } from '../../../shared/roomDirectory.ts';
import { CHARACTER_IDS } from '../../data/characters.ts';
import { BOARD_TILE_COUNT, STAR_COST_DUST } from '../boardData.ts';
import {
  advanceBoardPosition,
  computeBonusAwards,
  createSeededRng,
  pickNextStarTile,
  rewardDustForRank,
  rollDiceFace,
  seededShuffle,
  tryClaimStar,
} from '../boardEngine.ts';

describe('boardEngine', () => {
  it('wraps cleanly around 24 tiles and detects passing Start & Star tiles', () => {
    const res = advanceBoardPosition(22, 5, 2);
    expect(res.newTile).toBe((22 + 5) % BOARD_TILE_COUNT);
    expect(res.passedStart).toBe(true);
    expect(res.reachedStar).toBe(true);
    expect(res.pathTiles).toEqual([23, 0, 1, 2, 3]);
  });

  it('produces deterministic seeded shuffles across multiplayer devices', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const runA = seededShuffle(items, createSeededRng(20261224));
    const runB = seededShuffle(items, createSeededRng(20261224));
    expect(runA).toEqual(runB);
  });

  it('supports rolling standard and custom character dice for all 10 characters', () => {
    for (const id of CHARACTER_IDS) {
      const std = rollDiceFace(id, 'standard', () => 0.5);
      expect(std.face.steps).toBeGreaterThanOrEqual(1);
      expect(std.face.steps).toBeLessThanOrEqual(6);

      const custom = rollDiceFace(id, 'character', () => 0.99);
      expect(custom.faceIndex).toBe(5);
      expect(custom.face.label.length).toBeGreaterThan(0);
    }
  });

  it('claims a star only when dust >= STAR_COST_DUST and moves star to a new tile', () => {
    expect(tryClaimStar(STAR_COST_DUST - 1)).toEqual({
      claimed: false,
      remainingDust: STAR_COST_DUST - 1,
    });
    expect(tryClaimStar(STAR_COST_DUST + 4)).toEqual({
      claimed: true,
      remainingDust: 4,
    });
    const nextStar = pickNextStarTile(4, () => 0.2);
    expect(nextStar).not.toBe(4);
  });

  it('computes Bonus Stars awards and rank dust rewards', () => {
    const awards = computeBonusAwards([
      { id: 'p1', name: '甲', stars: 1, dust: 5, bestCombo: 9, booksExplored: 3, diceTotalSteps: 14 },
      { id: 'p2', name: '乙', stars: 1, dust: 8, bestCombo: 4, booksExplored: 11, diceTotalSteps: 22 },
    ]);
    expect(awards.length).toBe(3);
    expect(awards.find((a) => a.title === '連擊星光獎')?.playerId).toBe('p1');
    expect(awards.find((a) => a.title === '精讀探索之星')?.playerId).toBe('p2');
    expect(awards.find((a) => a.title === '遠行萬里獎')?.playerId).toBe('p2');
    expect(rewardDustForRank(1)).toBeGreaterThan(rewardDustForRank(2));
    expect(rewardDustForRank(4)).toBeGreaterThan(0);
  });

  it('runs a full PartyRoomCore skill + shield interaction without violence', () => {
    const inbox = new Map<string, ServerMessage[]>();
    const core = new PartyRoomCore(
      'STAR',
      { id: 'host', name: '房主', characterId: 'paul' },
      { mode: 'freeplay', selectedGameId: 'trait-link-match' },
      {
        onBroadcast: () => {},
        onSendTo: (pid, msg) => {
          inbox.set(pid, [...(inbox.get(pid) ?? []), msg]);
        },
      },
    );

    const joined = core.addGuest('guest1', '挪亞朋友', 'noah');
    expect(joined.ok).toBe(true);

    core.handleAction('host', { type: 'start_party' });
    // Noah starts with 1 Rainbow Shield charge -> Paul's scroll_peek should be blocked cleanly!
    core.handleAction('host', { type: 'trigger_skill', skillType: 'scroll_peek' });

    const guestMsgs = inbox.get('guest1') ?? [];
    const disruption = guestMsgs.find((m) => m.type === 'incoming_disruption');
    expect(disruption).toBeDefined();
    if (disruption?.type === 'incoming_disruption') {
      expect(disruption.kind).toBe('scroll_peek');
      expect(disruption.blockedByShield).toBe(true);
    }

    core.dispose();
  });

  it('blocks skill spoofing, skill spam cooldown, mid-game shield exploits, and score spikes', () => {
    const inbox = new Map<string, ServerMessage[]>();
    const core = new PartyRoomCore(
      'SAFE',
      { id: 'host', name: '摩西房主', characterId: 'moses' },
      { mode: 'freeplay', selectedGameId: 'trait-link-match' },
      {
        onBroadcast: () => {},
        onSendTo: (pid, msg) => {
          inbox.set(pid, [...(inbox.get(pid) ?? []), msg]);
        },
      },
    );

    // 尊重兩位真人都挑選相同聖經人物（不會偷偷替換訪客選角）
    expect(core.addGuest('g1', '大衛夥伴', 'moses')).toEqual({ ok: true });
    expect(core.getSnapshot().players[1].characterId).toBe('moses');

    core.handleAction('host', { type: 'start_party' });

    // 開局後拒絕中途硬闖入進行中的房間
    const lateJoin = core.addGuest('late', '遲到夥伴', 'david');
    expect(lateJoin.ok).toBe(false);

    // 進行中不可切換挪亞偷刷護盾
    core.handleAction('host', { type: 'update_player', characterId: 'noah' });
    expect(core.getSnapshot().players[0].characterId).toBe('moses');
    expect(core.getSnapshot().players[0].shieldCharges).toBe(0);

    // 摩西試圖偽造保羅的干擾技能應被拒絕
    core.handleAction('host', { type: 'trigger_skill', skillType: 'scroll_peek' });
    expect((inbox.get('g1') ?? []).filter((m) => m.type === 'incoming_disruption')).toHaveLength(0);

    // 單次進度分數跳躍過大應被合理上限節流
    core.handleAction('host', {
      type: 'minigame_progress',
      score: 99999,
      progress: 50,
      booksExploredDelta: 99,
    });
    const hostState = core.getSnapshot().players[0];
    expect(hostState.roundMiniGameScore).toBeLessThanOrEqual(1400);
    expect(hostState.booksExplored).toBeLessThanOrEqual(5);

    core.dispose();
  });

  it('prevents board turn deadlock if the active player disconnects mid-turn', () => {
    const core = new PartyRoomCore(
      'TURN',
      { id: 'host', name: '房主', characterId: 'esther' },
      { mode: 'board', maxRounds: 5 },
      { onBroadcast: () => {}, onSendTo: () => {} },
    );
    expect(core.addGuest('g1', '夥伴', 'david')).toEqual({ ok: true });
    core.handleAction('host', { type: 'start_party' });
    expect(core.getSnapshot().phase).toBe('board_turn');

    // 房主於第 1 順位擲骰前突然斷線 → g1 接任房主且棋盤不卡死
    const empty = core.removePlayer('host');
    expect(empty).toBe(false);
    const snap = core.getSnapshot();
    expect(snap.hostId).toBe('g1');
    expect(snap.players).toHaveLength(1);
    expect(snap.board.activeTurnIndex).toBe(0);

    core.dispose();
  });

  it('broadcasts sanitized room chat messages and enforces anti-spam cooldown', () => {
    const core = new PartyRoomCore(
      'CHAT',
      { id: 'host', name: '小凱', characterId: 'moses' },
      { mode: 'board', maxRounds: 3 },
      { onBroadcast: () => {}, onSendTo: () => {} },
    );
    expect(core.addGuest('g1', '美玲', 'esther')).toEqual({ ok: true });

    core.handleAction('host', { type: 'send_chat', text: '  大家好！準備開始囉  ' });
    // 連續 0ms 內洗頻應被冷卻攔截
    core.handleAction('host', { type: 'send_chat', text: '洗頻測試' });
    // 另一位玩家發訊可正常通過
    core.handleAction('g1', { type: 'send_chat', text: '我準備好了！' });

    const chat = core.getSnapshot().chat;
    expect(chat).toHaveLength(2);
    expect(chat[0].playerName).toBe('小凱');
    expect(chat[0].text).toBe('大家好！準備開始囉');
    expect(chat[1].playerName).toBe('美玲');
    expect(chat[1].text).toBe('我準備好了！');

    core.dispose();
  });

  it('publishes live room status (waiting -> playing -> finished) and allows joining finished freeplay rooms', () => {
    const core = new PartyRoomCore(
      'LIVE',
      { id: 'host', name: '小凱', characterId: 'david' },
      { mode: 'freeplay', selectedGameId: 'bible-memory-flip' },
      { onBroadcast: () => {}, onSendTo: () => {} },
    );

    const waitingItem = buildRoomDirectoryItem(core.getSnapshot());
    expect(waitingItem.status).toBe('waiting');
    expect(waitingItem.joinable).toBe(true);

    core.handleAction('host', { type: 'start_party' });
    const playingItem = buildRoomDirectoryItem(core.getSnapshot());
    expect(playingItem.status).toBe('playing');
    expect(playingItem.joinable).toBe(false);

    // 房主完成本局小遊戲 → 進入結算（finished）→ 大廳應顯示可選角加入下一局！
    core.handleAction('host', {
      type: 'minigame_progress',
      score: 400,
      progress: 100,
      finished: true,
    });
    const finishedItem = buildRoomDirectoryItem(core.getSnapshot());
    expect(finishedItem.status).toBe('finished');
    expect(finishedItem.joinable).toBe(true);

    // 新玩家此時從大廳點「選角加入下一局」應可成功進入該房間！
    expect(core.addGuest('newcomer', '美玲', 'ruth')).toEqual({ ok: true });
    expect(core.getSnapshot().players).toHaveLength(2);

    core.dispose();
  });
});
