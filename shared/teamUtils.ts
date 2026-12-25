import type {
  MatchFormat,
  MiniGameRanking,
  PlayerState,
  TeamId,
} from './protocol.ts';

export interface TeamMeta {
  id: TeamId;
  name: string;
  shortName: string;
  badge: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const TEAM_META: Record<TeamId, TeamMeta> = {
  blue: {
    id: 'blue',
    name: '聖光藍隊',
    shortName: '藍隊',
    badge: '🟦',
    color: '#1A6FD1',
    bgColor: '#EBF5FF',
    borderColor: '#1A6FD1',
  },
  gold: {
    id: 'gold',
    name: '彩虹金隊',
    shortName: '金隊',
    badge: '🟨',
    color: '#C97A0A',
    bgColor: '#FFF6DE',
    borderColor: '#D98A16',
  },
};

export interface MatchFormatMeta {
  id: MatchFormat;
  label: string;
  shortLabel: string;
  perTeam: number;
  totalPlayers: number;
  description: string;
}

export const MATCH_FORMAT_META: Record<MatchFormat, MatchFormatMeta> = {
  ffa: {
    id: 'ffa',
    label: '個人賽',
    shortLabel: '個人',
    perTeam: 0,
    totalPlayers: 0,
    description: '各自計分爭奪第一名',
  },
  team2v2: {
    id: 'team2v2',
    label: '2v2 團隊賽',
    shortLabel: '2v2',
    perTeam: 2,
    totalPlayers: 4,
    description: '每隊 2 人（共 4 人），人數不足自動補電腦隊友',
  },
  team3v3: {
    id: 'team3v3',
    label: '3v3 團隊賽',
    shortLabel: '3v3',
    perTeam: 3,
    totalPlayers: 6,
    description: '每隊 3 人（共 6 人），人數不足自動補電腦隊友',
  },
  team4v4: {
    id: 'team4v4',
    label: '4v4 團隊賽',
    shortLabel: '4v4',
    perTeam: 4,
    totalPlayers: 8,
    description: '每隊 4 人（共 8 人），人數不足自動補電腦隊友',
  },
};

export function isTeamFormat(format: MatchFormat | undefined): boolean {
  return format === 'team2v2' || format === 'team3v3' || format === 'team4v4';
}

export function getTeamTargetPerSide(format: MatchFormat | undefined): number {
  if (!format) return 0;
  return MATCH_FORMAT_META[format]?.perTeam ?? 0;
}

export function getTeamTargetTotal(format: MatchFormat | undefined): number {
  if (!format) return 0;
  return MATCH_FORMAT_META[format]?.totalPlayers ?? 0;
}

/** 若真人／房間人數超過目前團隊賽制上限，自動升級成可容納的 3v3 或 4v4 */
export function fitTeamFormatForPlayerCount(
  format: MatchFormat,
  playerCount: number,
): MatchFormat {
  if (!isTeamFormat(format)) return 'ffa';
  if (playerCount > 6) return 'team4v4';
  if (playerCount > 4 && format === 'team2v2') return 'team3v3';
  return format;
}

export function resolvePlayerTeam(player: { team?: TeamId }, fallbackIndex = 0): TeamId {
  if (player.team === 'blue' || player.team === 'gold') return player.team;
  return fallbackIndex % 2 === 0 ? 'blue' : 'gold';
}

export interface MiniGameTeamSideSummary {
  team: TeamId;
  totalScore: number;
  memberCount: number;
  mvpName: string;
  mvpScore: number;
}

export interface MiniGameTeamStanding {
  blue: MiniGameTeamSideSummary;
  gold: MiniGameTeamSideSummary;
  winner: TeamId | 'tie';
}

export function computeMiniGameTeamStanding(
  players: PlayerState[],
  rankings?: MiniGameRanking[],
): MiniGameTeamStanding {
  const playerTeamById = new Map<string, TeamId>();
  players.forEach((p, idx) => {
    playerTeamById.set(p.id, resolvePlayerTeam(p, idx));
  });

  const makeSide = (team: TeamId): MiniGameTeamSideSummary => ({
    team,
    totalScore: 0,
    memberCount: 0,
    mvpName: '',
    mvpScore: -1,
  });

  const sides: Record<TeamId, MiniGameTeamSideSummary> = {
    blue: makeSide('blue'),
    gold: makeSide('gold'),
  };

  if (rankings && rankings.length > 0) {
    rankings.forEach((r, idx) => {
      const team = r.team ?? playerTeamById.get(r.playerId) ?? (idx % 2 === 0 ? 'blue' : 'gold');
      const s = sides[team];
      s.totalScore += r.score;
      s.memberCount += 1;
      if (r.score > s.mvpScore) {
        s.mvpScore = r.score;
        s.mvpName = r.name;
      }
    });
  } else {
    players.forEach((p, idx) => {
      const team = resolvePlayerTeam(p, idx);
      const s = sides[team];
      s.totalScore += p.roundMiniGameScore;
      s.memberCount += 1;
      if (p.roundMiniGameScore > s.mvpScore) {
        s.mvpScore = p.roundMiniGameScore;
        s.mvpName = p.name;
      }
    });
  }

  for (const team of ['blue', 'gold'] as const) {
    if (sides[team].mvpScore < 0) sides[team].mvpScore = 0;
  }

  const winner: TeamId | 'tie' =
    sides.blue.totalScore > sides.gold.totalScore
      ? 'blue'
      : sides.gold.totalScore > sides.blue.totalScore
        ? 'gold'
        : 'tie';

  return { blue: sides.blue, gold: sides.gold, winner };
}

export interface BoardTeamSideSummary {
  team: TeamId;
  totalStars: number;
  totalDust: number;
  totalMiniGameScore: number;
  memberCount: number;
  mvpName: string;
}

export interface BoardTeamStanding {
  blue: BoardTeamSideSummary;
  gold: BoardTeamSideSummary;
  winner: TeamId | 'tie';
}

export function computeBoardTeamStanding(players: PlayerState[]): BoardTeamStanding {
  const makeSide = (team: TeamId): BoardTeamSideSummary => ({
    team,
    totalStars: 0,
    totalDust: 0,
    totalMiniGameScore: 0,
    memberCount: 0,
    mvpName: '',
  });

  const sides: Record<TeamId, BoardTeamSideSummary> = {
    blue: makeSide('blue'),
    gold: makeSide('gold'),
  };
  const mvpWeight: Record<TeamId, number> = { blue: -1, gold: -1 };

  players.forEach((p, idx) => {
    const team = resolvePlayerTeam(p, idx);
    const s = sides[team];
    s.totalStars += p.stars;
    s.totalDust += p.dust;
    s.totalMiniGameScore += p.totalMiniGameScore;
    s.memberCount += 1;
    const weight = p.stars * 100000 + p.dust * 1000 + p.totalMiniGameScore;
    if (weight > mvpWeight[team]) {
      mvpWeight[team] = weight;
      s.mvpName = p.name;
    }
  });

  const cmp =
    sides.blue.totalStars - sides.gold.totalStars ||
    sides.blue.totalDust - sides.gold.totalDust ||
    sides.blue.totalMiniGameScore - sides.gold.totalMiniGameScore;

  const winner: TeamId | 'tie' = cmp > 0 ? 'blue' : cmp < 0 ? 'gold' : 'tie';
  return { blue: sides.blue, gold: sides.gold, winner };
}
