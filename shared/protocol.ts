import type { CharacterId, SkillEffectType } from '../src/data/characters.ts';

export type MiniGameId =
  | 'trait-link-match'
  | 'bible-memory-flip'
  | 'ark-builders'
  | 'bible-jigsaw-5x5'
  | 'bible-map-pin'
  | 'galilee-fishing'
  | 'bible-treasure-hunt'
  | 'loaves-fishes-relay'
  | 'dove-verse-builder'
  | 'bible-family-links'
  | 'clue-kart-rally'
  | 'scroll-rush-sorter'
  | 'timeline-express';

export const MINI_GAME_IDS: MiniGameId[] = [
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
];

export type PartyMode = 'board' | 'freeplay';

export type TeamId = 'blue' | 'gold';

export type MatchFormat = 'ffa' | 'team2v2' | 'team3v3' | 'team4v4';

export const MATCH_FORMAT_OPTIONS: readonly MatchFormat[] = [
  'ffa',
  'team2v2',
  'team3v3',
  'team4v4',
] as const;

export type RoomPhase =
  | 'lobby'
  | 'board_turn'
  | 'minigame_intro'
  | 'minigame_playing'
  | 'minigame_results'
  | 'party_finished';

export type DisruptionKind = 'scroll_peek' | 'bubble_shuffle' | 'harp_notes';

export const BOARD_ROUND_OPTIONS = [3, 5] as const;
export type BoardRoundCount = (typeof BOARD_ROUND_OPTIONS)[number];

/** 全平台同時開啟的公開多人房間上限 */
export const MAX_ACTIVE_ROOMS = 5;

export interface PlayerState {
  id: string;
  name: string;
  characterId: CharacterId;
  isHost: boolean;
  isBot: boolean;
  /** 團隊模式所屬隊伍（藍隊／金隊） */
  team?: TeamId;
  stars: number;
  dust: number;
  boardTile: number;
  shieldCharges: number;
  totalMiniGameScore: number;
  roundMiniGameScore: number;
  roundMiniGameDone: boolean;
  /** 0..100 進度條，用於賽道競速與即時排行顯示 */
  roundProgress: number;
  booksExplored: number;
  bestCombo: number;
  diceTotalSteps: number;
}

export interface DiceRollEvent {
  id: string;
  playerId: string;
  playerName: string;
  characterId: CharacterId;
  diceChoice: 'standard' | 'character';
  faceLabel: string;
  steps: number;
  fromTile: number;
  toTile: number;
  tileName: string;
  summary: string;
  claimedStar: boolean;
}

export interface PendingSurpriseQuiz {
  playerId: string;
  cardId: string;
}

export interface BoardState {
  currentRound: number;
  maxRounds: BoardRoundCount;
  activeTurnIndex: number;
  starTileIndex: number;
  lastDiceEvent: DiceRollEvent | null;
  pendingSurpriseQuiz: PendingSurpriseQuiz | null;
  playedMiniGames: MiniGameId[];
}

export interface MiniGameRanking {
  playerId: string;
  name: string;
  characterId: CharacterId;
  team?: TeamId;
  score: number;
  rank: number;
  dustEarned: number;
}

export interface ActiveMiniGameState {
  gameId: MiniGameId;
  seed: number;
  durationSec: number;
  remainingSec: number;
  rankings: MiniGameRanking[];
}

export interface BonusAward {
  title: string;
  icon: string;
  playerId: string;
  reason: string;
}

export interface FeedEvent {
  id: string;
  ts: number;
  text: string;
  tone: 'system' | 'star' | 'skill' | 'blessing';
}

export interface ChatMessage {
  id: string;
  ts: number;
  playerId: string;
  playerName: string;
  characterId: CharacterId;
  text: string;
}

export interface HubChatMessage {
  id: string;
  ts: number;
  senderName: string;
  characterId?: CharacterId;
  text: string;
}

export type DirectoryRoomStatus = 'waiting' | 'playing' | 'finished';

export interface RoomDirectoryItem {
  code: string;
  hostName: string;
  hostCharacterId: CharacterId;
  mode: PartyMode;
  matchFormat?: MatchFormat;
  selectedGameId: MiniGameId;
  phase: RoomPhase;
  status: DirectoryRoomStatus;
  statusLabel: string;
  playerCount: number;
  maxPlayers: number;
  joinable: boolean;
  updatedAt: number;
}

export type LeaderboardCategory = 'board' | 'minigame';

export interface DailyLeaderboardEntry {
  id: string;
  /** 本地日期鍵 YYYY-MM-DD（每日 00:00 自動換日重置） */
  dateKey: string;
  playerName: string;
  characterId: CharacterId;
  score: number;
  category: LeaderboardCategory;
  sourceId: string;
  sourceLabel: string;
  /** 隱私保護用的單向雜湊 IP／裝置識別碼（僅供同 IP 去重，絕不存原始 IP） */
  ipHash?: string;
  ts: number;
}

export interface HubSnapshot {
  rooms: RoomDirectoryItem[];
  chat: HubChatMessage[];
  leaderboard: DailyLeaderboardEntry[];
  dateKey: string;
  onlineCount: number;
}

export interface RoomSnapshot {
  code: string;
  mode: PartyMode;
  matchFormat: MatchFormat;
  phase: RoomPhase;
  hostId: string;
  selectedGameId: MiniGameId;
  players: PlayerState[];
  board: BoardState;
  activeMiniGame: ActiveMiniGameState | null;
  bonusAwards: BonusAward[];
  feed: FeedEvent[];
  chat: ChatMessage[];
}

export type ClientMessage =
  | {
      type: 'create_room';
      mode: PartyMode;
      matchFormat?: MatchFormat;
      selectedGameId?: MiniGameId;
      maxRounds?: BoardRoundCount;
      player: {
        name: string;
        characterId: CharacterId;
      };
    }
  | {
      type: 'join_room';
      code: string;
      player: {
        name: string;
        characterId: CharacterId;
      };
    }
  | {
      type: 'update_player';
      name?: string;
      characterId?: CharacterId;
    }
  | {
      type: 'configure_room';
      mode?: PartyMode;
      matchFormat?: MatchFormat;
      selectedGameId?: MiniGameId;
      maxRounds?: BoardRoundCount;
    }
  | {
      type: 'switch_team';
      team: TeamId;
      targetPlayerId?: string;
    }
  | {
      type: 'balance_teams';
    }
  | {
      type: 'fill_bots';
      targetCount?: number;
    }
  | {
      type: 'remove_bots';
    }
  | {
      type: 'start_party';
    }
  | {
      type: 'roll_dice';
      diceChoice: 'standard' | 'character';
    }
  | {
      type: 'answer_surprise_quiz';
      optionIndex: 0 | 1;
    }
  | {
      type: 'launch_minigame';
      gameId?: MiniGameId;
    }
  | {
      type: 'minigame_progress';
      score: number;
      progress: number;
      combo?: number;
      booksExploredDelta?: number;
      finished?: boolean;
    }
  | {
      type: 'trigger_skill';
      skillType: SkillEffectType;
    }
  | {
      type: 'continue_after_minigame';
      nextGameId?: MiniGameId;
    }
  | {
      type: 'send_chat';
      text: string;
    }
  | {
      type: 'return_to_lobby';
    }
  | {
      type: 'hub_subscribe';
    }
  | {
      type: 'hub_send_chat';
      senderName: string;
      characterId?: CharacterId;
      text: string;
    }
  | {
      type: 'hub_submit_scores';
      entries: DailyLeaderboardEntry[];
    }
  | {
      type: 'leave_room';
    };

export type ServerMessage =
  | {
      type: 'welcome';
      playerId: string;
      room: RoomSnapshot;
    }
  | {
      type: 'room_state';
      room: RoomSnapshot;
    }
  | {
      type: 'hub_state';
      hub: HubSnapshot;
    }
  | {
      type: 'incoming_disruption';
      fromName: string;
      fromCharacterId: CharacterId;
      kind: DisruptionKind;
      blockedByShield: boolean;
    }
  | {
      type: 'error';
      message: string;
    };
