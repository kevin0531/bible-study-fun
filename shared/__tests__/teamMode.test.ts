import { describe, expect, it } from 'vitest';
import { PartyRoomCore } from '../partyEngine.ts';
import type { ServerMessage } from '../protocol.ts';
import { buildRoomDirectoryItem } from '../roomDirectory.ts';
import { computeBoardTeamStanding, computeMiniGameTeamStanding } from '../teamUtils.ts';

function createHarness(matchFormat: 'ffa' | 'team2v2' | 'team3v3' | 'team4v4' = 'team2v2') {
  const broadcasts: ServerMessage[] = [];
  const direct = new Map<string, ServerMessage[]>();
  const core = new PartyRoomCore(
    'TEAM',
    { id: 'host', name: '房主', characterId: 'jonah' },
    { mode: 'freeplay', matchFormat, selectedGameId: 'trait-link-match' },
    {
      onBroadcast: (msg) => broadcasts.push(msg),
      onSendTo: (pid, msg) => {
        const list = direct.get(pid) ?? [];
        list.push(msg);
        direct.set(pid, list);
      },
    },
  );
  return { core, broadcasts, direct };
}

describe('Team Mode (2v2 / 3v3 / 4v4)', () => {
  it('auto-fills balanced AI teammates for 2v2, 3v3 and 4v4 on start_party', () => {
    for (const [fmt, expectedTotal, expectedSide] of [
      ['team2v2', 4, 2],
      ['team3v3', 6, 3],
      ['team4v4', 8, 4],
    ] as const) {
      const { core } = createHarness(fmt);
      core.handleAction('host', { type: 'start_party' });
      const snap = core.getSnapshot();
      expect(snap.matchFormat).toBe(fmt);
      expect(snap.players).toHaveLength(expectedTotal);
      expect(snap.players.filter((p) => p.team === 'blue')).toHaveLength(expectedSide);
      expect(snap.players.filter((p) => p.team === 'gold')).toHaveLength(expectedSide);
      core.dispose();
    }
  });

  it('allows switching teams, swapping with a bot when full, and auto-upgrading 2v2 to 3v3 when a 5th human joins', () => {
    const { core } = createHarness('team2v2');
    core.addGuest('p2', '旅人二', 'ruth');
    core.addGuest('p3', '旅人三', 'esther');
    core.handleAction('host', { type: 'fill_bots', targetCount: 4 });

    let snap = core.getSnapshot();
    expect(snap.players).toHaveLength(4);
    expect(snap.players.find((p) => p.id === 'host')?.team).toBe('blue');

    // Switch host to gold even when gold already has 2 members (swaps with a bot)
    core.handleAction('host', { type: 'switch_team', team: 'gold' });
    snap = core.getSnapshot();
    expect(snap.players.find((p) => p.id === 'host')?.team).toBe('gold');
    expect(snap.players.filter((p) => p.team === 'blue')).toHaveLength(2);
    expect(snap.players.filter((p) => p.team === 'gold')).toHaveLength(2);

    // 4th human replaces bot; 5th human upgrades 2v2 -> 3v3 without rejecting anyone
    expect(core.addGuest('p4', '旅人四', 'david').ok).toBe(true);
    expect(core.addGuest('p5', '旅人五', 'noah').ok).toBe(true);
    snap = core.getSnapshot();
    expect(snap.matchFormat).toBe('team3v3');
    expect(snap.players.filter((p) => !p.isBot)).toHaveLength(5);

    const dir = buildRoomDirectoryItem(snap);
    expect(dir.matchFormat).toBe('team3v3');
    expect(dir.statusLabel).toContain('3v3');
    core.dispose();
  });

  it('targets only enemy team with disruptions and shares Noah shield with a teammate', () => {
    const { core, direct } = createHarness('team2v2');
    // Put host (peter -> bubble_shuffle) & teammate (noah -> shield) on blue; rivals on gold
    core.addGuest('mate', '藍隊隊友', 'noah');
    core.addGuest('foe1', '金隊一號', 'moses');
    core.addGuest('foe2', '金隊二號', 'david');
    core.handleAction('host', { type: 'switch_team', team: 'blue', targetPlayerId: 'host' });
    core.handleAction('host', { type: 'switch_team', team: 'blue', targetPlayerId: 'mate' });
    core.handleAction('host', { type: 'switch_team', team: 'gold', targetPlayerId: 'foe1' });
    core.handleAction('host', { type: 'switch_team', team: 'gold', targetPlayerId: 'foe2' });

    core.handleAction('host', { type: 'start_party' });

    // Give teammate higher score than enemies to prove disruption NEVER hits teammates!
    core.handleAction('mate', { type: 'minigame_progress', score: 900, progress: 50 });
    core.handleAction('foe1', { type: 'minigame_progress', score: 500, progress: 40 });
    core.handleAction('foe2', { type: 'minigame_progress', score: 200, progress: 20 });

    core.handleAction('host', { type: 'trigger_skill', skillType: 'bubble_shuffle' });

    const mateMsgs = (direct.get('mate') ?? []).filter((m) => m.type === 'incoming_disruption');
    const foe1Msgs = (direct.get('foe1') ?? []).filter((m) => m.type === 'incoming_disruption');
    expect(mateMsgs).toHaveLength(0);
    expect(foe1Msgs).toHaveLength(1);

    // Noah uses shield -> grants shield to host teammate too!
    expect(core.getSnapshot().players.find((p) => p.id === 'host')?.shieldCharges).toBe(0);
    core.handleAction('mate', { type: 'trigger_skill', skillType: 'shield' });
    expect(core.getSnapshot().players.find((p) => p.id === 'host')?.shieldCharges).toBe(1);
    core.dispose();
  });

  it('computes team mini-game scores, awards +3 team bonus dust, and computes board team standings', () => {
    const { core } = createHarness('team2v2');
    core.addGuest('mate', '藍隊二號', 'ruth');
    core.addGuest('foe1', '金隊一號', 'moses');
    core.addGuest('foe2', '金隊二號', 'david');
    core.handleAction('host', { type: 'switch_team', team: 'blue', targetPlayerId: 'host' });
    core.handleAction('host', { type: 'switch_team', team: 'blue', targetPlayerId: 'mate' });
    core.handleAction('host', { type: 'switch_team', team: 'gold', targetPlayerId: 'foe1' });
    core.handleAction('host', { type: 'switch_team', team: 'gold', targetPlayerId: 'foe2' });

    core.handleAction('host', { type: 'start_party' });
    core.handleAction('host', { type: 'minigame_progress', score: 600, progress: 100, finished: true });
    core.handleAction('mate', { type: 'minigame_progress', score: 500, progress: 100, finished: true });
    core.handleAction('foe1', { type: 'minigame_progress', score: 700, progress: 100, finished: true });
    core.handleAction('foe2', { type: 'minigame_progress', score: 100, progress: 100, finished: true });

    const snap = core.getSnapshot();
    expect(snap.phase).toBe('minigame_results');
    const standing = computeMiniGameTeamStanding(snap.players, snap.activeMiniGame?.rankings);
    // Blue 1100 vs Gold 800 -> Blue wins even though Gold had the #1 individual scorer!
    expect(standing.blue.totalScore).toBe(1100);
    expect(standing.gold.totalScore).toBe(800);
    expect(standing.winner).toBe('blue');
    expect(standing.blue.mvpName).toBe('房主');
    expect(standing.gold.mvpName).toBe('金隊一號');

    // Host finished rank #2 (base +7 dust) + team win bonus (+3 dust) = +10 dust
    const hostRank = snap.activeMiniGame?.rankings.find((r) => r.playerId === 'host');
    expect(hostRank?.dustEarned).toBe(10);

    const boardStanding = computeBoardTeamStanding(snap.players);
    expect(boardStanding.blue.memberCount).toBe(2);
    expect(boardStanding.gold.memberCount).toBe(2);
    core.dispose();
  });
});
