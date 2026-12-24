import { CHARACTERS_BY_ID, CharacterId, DiceFace } from '../data/characters.ts';
import { BOARD_TILE_COUNT, STAR_CANDIDATE_TILES, STAR_COST_DUST } from './boardData.ts';

/** 決定性偽亂數生成器（Mulberry32），確保多人房間同一種子抽題完全一致 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const STANDARD_DICE: [DiceFace, DiceFace, DiceFace, DiceFace, DiceFace, DiceFace] = [
  { steps: 1, label: '1 步' },
  { steps: 2, label: '2 步' },
  { steps: 3, label: '3 步' },
  { steps: 4, label: '4 步' },
  { steps: 5, label: '5 步' },
  { steps: 6, label: '6 步' },
];

export function rollDiceFace(
  characterId: CharacterId,
  diceChoice: 'standard' | 'character',
  rng: () => number = Math.random,
): { face: DiceFace; faceIndex: number } {
  const faces =
    diceChoice === 'character'
      ? CHARACTERS_BY_ID[characterId].customDice
      : STANDARD_DICE;
  const faceIndex = Math.min(5, Math.floor(rng() * 6));
  return { face: faces[faceIndex], faceIndex };
}

export interface StepAdvanceResult {
  newTile: number;
  passedStart: boolean;
  reachedStar: boolean;
  pathTiles: number[];
}

/**
 * 計算玩家在 24 格環形棋盤前進 steps 步後的落點與途經事件
 */
export function advanceBoardPosition(
  fromTile: number,
  steps: number,
  starTileIndex: number,
): StepAdvanceResult {
  const safeSteps = Math.max(0, Math.floor(steps));
  const pathTiles: number[] = [];
  let cursor = ((fromTile % BOARD_TILE_COUNT) + BOARD_TILE_COUNT) % BOARD_TILE_COUNT;
  let passedStart = false;
  let reachedStar = false;

  for (let s = 1; s <= safeSteps; s++) {
    cursor = (cursor + 1) % BOARD_TILE_COUNT;
    pathTiles.push(cursor);
    if (cursor === 0) passedStart = true;
    if (cursor === starTileIndex) reachedStar = true;
  }

  return {
    newTile: cursor,
    passedStart,
    reachedStar,
    pathTiles,
  };
}

export function pickNextStarTile(currentStarTile: number, rng: () => number = Math.random): number {
  const candidates = STAR_CANDIDATE_TILES.filter((t) => t !== currentStarTile);
  if (candidates.length === 0) return STAR_CANDIDATE_TILES[0];
  return candidates[Math.floor(rng() * candidates.length)];
}

export function tryClaimStar(
  currentDust: number,
): { claimed: boolean; remainingDust: number } {
  if (currentDust >= STAR_COST_DUST) {
    return { claimed: true, remainingDust: currentDust - STAR_COST_DUST };
  }
  return { claimed: false, remainingDust: currentDust };
}

export interface BonusAwardCandidate {
  id: string;
  name: string;
  stars: number;
  dust: number;
  bestCombo: number;
  booksExplored: number;
  diceTotalSteps: number;
}

export interface ComputedBonusAward {
  title: string;
  icon: string;
  playerId: string;
  reason: string;
}

/**
 * 終局加碼大獎（Mario Party Bonus Stars）：讓所有人到最後一刻都充滿期待！
 */
export function computeBonusAwards(players: BonusAwardCandidate[]): ComputedBonusAward[] {
  if (players.length === 0) return [];

  const awards: ComputedBonusAward[] = [];

  const comboKing = [...players].sort((a, b) => b.bestCombo - a.bestCombo)[0];
  if (comboKing && comboKing.bestCombo > 0) {
    awards.push({
      title: '連擊星光獎',
      icon: '⚡',
      playerId: comboKing.id,
      reason: `創下最高 ${comboKing.bestCombo} 連擊紀錄（+1 顆聖光之星）`,
    });
  }

  const scholar = [...players].sort((a, b) => b.booksExplored - a.booksExplored)[0];
  if (scholar && scholar.booksExplored > 0) {
    awards.push({
      title: '精讀探索之星',
      icon: '📖',
      playerId: scholar.id,
      reason: `累計互動 ${scholar.booksExplored} 次聖經人物與卷目（+1 顆聖光之星）`,
    });
  }

  const traveler = [...players].sort((a, b) => b.diceTotalSteps - a.diceTotalSteps)[0];
  if (traveler && traveler.diceTotalSteps > 0) {
    awards.push({
      title: '遠行萬里獎',
      icon: '🎲',
      playerId: traveler.id,
      reason: `棋盤總步數高達 ${traveler.diceTotalSteps} 步（+1 顆聖光之星）`,
    });
  }

  return awards;
}

/** 小遊戲結算依名次頒發星塵獎勵（人人有獎，鼓勵新手） */
export function rewardDustForRank(rank: number): number {
  if (rank === 1) return 10;
  if (rank === 2) return 7;
  if (rank === 3) return 5;
  return 3;
}
