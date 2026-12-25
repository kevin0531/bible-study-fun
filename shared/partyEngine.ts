import { BOARD_TILES, STAR_CANDIDATE_TILES } from '../src/board/boardData.ts';
import {
  StepAdvanceResult,
  advanceBoardPosition,
  computeBonusAwards,
  pickNextStarTile,
  rewardDustForRank,
  rollDiceFace,
  tryClaimStar,
} from '../src/board/boardEngine.ts';
import { CHARACTERS_BY_ID, CHARACTER_IDS, CharacterId, SkillEffectType } from '../src/data/characters.ts';
import { BOARD_SURPRISE_CARDS } from '../src/data/traitQuestions.ts';
import {
  ActiveMiniGameState,
  BoardRoundCount,
  BoardState,
  BonusAward,
  ChatMessage,
  ClientMessage,
  DisruptionKind,
  FeedEvent,
  MatchFormat,
  MINI_GAME_IDS,
  MiniGameId,
  MiniGameRanking,
  PartyMode,
  PlayerState,
  RoomPhase,
  RoomSnapshot,
  ServerMessage,
  TeamId,
} from './protocol.ts';
import {
  clampProgress,
  clampScore,
  sanitizeBoardRounds,
  sanitizeCharacterId,
  sanitizeChatText,
  sanitizeMatchFormat,
  sanitizeMiniGameId,
  sanitizeName,
  sanitizePartyMode,
  sanitizeTeamId,
} from './sanitize.ts';
import {
  MATCH_FORMAT_META,
  TEAM_META,
  computeBoardTeamStanding,
  computeMiniGameTeamStanding,
  fitTeamFormatForPlayerCount,
  getTeamTargetPerSide,
  getTeamTargetTotal,
  isTeamFormat,
} from './teamUtils.ts';

export const MAX_PLAYERS_PER_ROOM = 8;

const SKILL_COOLDOWN_MS = 5500;
const CHAT_COOLDOWN_MS = 600;
const MAX_CHAT_HISTORY = 60;
const MAX_SKILLS_PER_ROUND = 6;
const MAX_SCORE_JUMP_PER_UPDATE = 1400;
const MAX_SCORE_PER_MINIGAME = 6000;
const MAX_BOOKS_DELTA_PER_ROUND = 25;

const MINI_GAME_DURATION: Record<MiniGameId, number> = {
  'trait-link-match': 45,
  'bible-memory-flip': 55,
  'ark-builders': 50,
  'bible-jigsaw-5x5': 90,
  'bible-map-pin': 50,
  'galilee-fishing': 45,
  'bible-treasure-hunt': 45,
  'loaves-fishes-relay': 40,
  'dove-verse-builder': 55,
  'bible-family-links': 45,
  'clue-kart-rally': 55,
  'scroll-rush-sorter': 35,
  'timeline-express': 45,
};

/** 桌遊模式中的回合小遊戲採極速緊湊節奏，讓 3 回合大富翁約 3 分鐘就能熱血完賽！ */
const BOARD_MINI_GAME_DURATION: Record<MiniGameId, number> = {
  'trait-link-match': 30,
  'bible-memory-flip': 38,
  'ark-builders': 35,
  'bible-jigsaw-5x5': 55,
  'bible-map-pin': 35,
  'galilee-fishing': 30,
  'bible-treasure-hunt': 32,
  'loaves-fishes-relay': 30,
  'dove-verse-builder': 38,
  'bible-family-links': 32,
  'clue-kart-rally': 35,
  'scroll-rush-sorter': 25,
  'timeline-express': 32,
};

const BOT_DISPLAY_NAMES = [
  '星光小羊',
  '經卷旅人',
  '加利利風',
  '伯利恆麥',
  '彩虹小鴿',
  '智慧燈塔',
  '紅海浪花',
];

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export interface PartyRoomCallbacks {
  onBroadcast: (msg: ServerMessage) => void;
  onSendTo: (playerId: string, msg: ServerMessage) => void;
}

/**
 * 權威房間核心（由本機單人、WebSocket 伺服器與 PeerJS P2P 房主完全共用）
 * 內建防作弊驗證（角色技能校驗、冷卻限流、單輪分數上限）與中途離線防卡死保護。
 */
export class PartyRoomCore {
  public readonly code: string;
  private mode: PartyMode;
  private matchFormat: MatchFormat = 'ffa';
  private phase: RoomPhase = 'lobby';
  private hostId: string;
  private selectedGameId: MiniGameId;
  private players: PlayerState[] = [];
  private board: BoardState;
  private activeMiniGame: ActiveMiniGameState | null = null;
  private bonusAwards: BonusAward[] = [];
  private feed: FeedEvent[] = [];
  private chat: ChatMessage[] = [];
  private callbacks: PartyRoomCallbacks;

  private lastSkillCastAt = new Map<string, number>();
  private lastChatAt = new Map<string, number>();
  private roundSkillCasts = new Map<string, number>();
  private roundBooksCount = new Map<string, number>();

  private miniGameTick: ReturnType<typeof setInterval> | null = null;
  private botActionTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    code: string,
    hostPlayer: { id: string; name: string; characterId: CharacterId },
    options: {
      mode: PartyMode;
      matchFormat?: MatchFormat;
      selectedGameId?: MiniGameId;
      maxRounds?: BoardRoundCount;
    },
    callbacks: PartyRoomCallbacks,
  ) {
    this.code = code;
    this.hostId = hostPlayer.id;
    this.mode = sanitizePartyMode(options.mode);
    this.matchFormat = sanitizeMatchFormat(options.matchFormat);
    this.selectedGameId = sanitizeMiniGameId(options.selectedGameId, 'trait-link-match');
    this.callbacks = callbacks;

    const firstStarTile =
      STAR_CANDIDATE_TILES[Math.floor(Math.random() * STAR_CANDIDATE_TILES.length)];

    this.board = {
      currentRound: 1,
      maxRounds: sanitizeBoardRounds(options.maxRounds ?? 3),
      activeTurnIndex: 0,
      starTileIndex: firstStarTile,
      lastDiceEvent: null,
      pendingSurpriseQuiz: null,
      playedMiniGames: [],
    };

    const charId = sanitizeCharacterId(hostPlayer.characterId, 'moses');
    const cleanName = sanitizeName(hostPlayer.name, '房主旅人');
    this.players.push(this.createPlayerState(hostPlayer.id, cleanName, charId, true, false));
    this.pushFeed(`🎉 ${cleanName}（${CHARACTERS_BY_ID[charId].name}）建立了考查班房間 ${code}！`, 'system');
  }

  public dispose(): void {
    this.clearTimers();
  }

  private clearTimers(): void {
    if (this.miniGameTick) {
      clearInterval(this.miniGameTick);
      this.miniGameTick = null;
    }
    if (this.botActionTimer) {
      clearTimeout(this.botActionTimer);
      this.botActionTimer = null;
    }
  }

  private createPlayerState(
    id: string,
    name: string,
    characterId: CharacterId,
    isHost: boolean,
    isBot: boolean,
    team?: TeamId,
  ): PlayerState {
    return {
      id,
      name,
      characterId,
      isHost,
      isBot,
      team: team ?? this.pickAutoTeam(),
      stars: 0,
      dust: 6,
      boardTile: 0,
      shieldCharges: characterId === 'noah' ? 1 : 0,
      totalMiniGameScore: 0,
      roundMiniGameScore: 0,
      roundMiniGameDone: false,
      roundProgress: 0,
      booksExplored: 0,
      bestCombo: 0,
      diceTotalSteps: 0,
    };
  }

  private countTeamMembers(team: TeamId): number {
    return this.players.filter((p) => p.team === team).length;
  }

  private pickAutoTeam(): TeamId {
    const blueCount = this.countTeamMembers('blue');
    const goldCount = this.countTeamMembers('gold');
    return blueCount <= goldCount ? 'blue' : 'gold';
  }

  private rebalanceAllTeams(): void {
    const humans = this.players.filter((p) => !p.isBot);
    const bots = this.players.filter((p) => p.isBot);
    const ordered = [...humans, ...bots];
    ordered.forEach((p, idx) => {
      p.team = idx % 2 === 0 ? 'blue' : 'gold';
    });
  }

  /** 確保兩隊人數嚴格符合目前團隊賽制（藍／金各 perTeam 人），不會超額也不會落單 */
  private normalizeTeamsForFormat(): void {
    if (!isTeamFormat(this.matchFormat)) return;
    this.matchFormat = fitTeamFormatForPlayerCount(this.matchFormat, this.players.length);
    const perTeam = getTeamTargetPerSide(this.matchFormat);
    for (const p of this.players) {
      if (p.team !== 'blue' && p.team !== 'gold') {
        p.team = this.pickAutoTeam();
      }
    }
    // 若任一隊超過 perTeam 人，優先移動電腦夥伴，其次移動非房主成員到另一隊
    for (const overTeam of ['blue', 'gold'] as const) {
      const otherTeam: TeamId = overTeam === 'blue' ? 'gold' : 'blue';
      while (this.countTeamMembers(overTeam) > perTeam) {
        const candidate =
          this.players.find((p) => p.team === overTeam && p.isBot) ??
          [...this.players].reverse().find((p) => p.team === overTeam && !p.isHost) ??
          this.players.find((p) => p.team === overTeam);
        if (!candidate) break;
        candidate.team = otherTeam;
      }
    }
  }

  /** 依藍、金交錯排列玩家順序，讓大富翁擲骰輪流更熱鬧 */
  private interleaveTeamTurnOrder(): void {
    const blues = this.players.filter((p) => p.team !== 'gold');
    const golds = this.players.filter((p) => p.team === 'gold');
    const merged: PlayerState[] = [];
    const maxLen = Math.max(blues.length, golds.length);
    for (let i = 0; i < maxLen; i++) {
      if (blues[i]) merged.push(blues[i]);
      if (golds[i]) merged.push(golds[i]);
    }
    this.players = merged;
  }

  private pushFeed(text: string, tone: FeedEvent['tone'] = 'system'): void {
    this.feed = [{ id: uid('ev'), ts: Date.now(), text, tone }, ...this.feed].slice(0, 14);
  }

  public getSnapshot(): RoomSnapshot {
    return {
      code: this.code,
      mode: this.mode,
      matchFormat: this.matchFormat,
      phase: this.phase,
      hostId: this.hostId,
      selectedGameId: this.selectedGameId,
      players: this.players.map((p) => ({ ...p })),
      board: {
        ...this.board,
        playedMiniGames: [...this.board.playedMiniGames],
        lastDiceEvent: this.board.lastDiceEvent ? { ...this.board.lastDiceEvent } : null,
        pendingSurpriseQuiz: this.board.pendingSurpriseQuiz
          ? { ...this.board.pendingSurpriseQuiz }
          : null,
      },
      activeMiniGame: this.activeMiniGame
        ? {
            ...this.activeMiniGame,
            rankings: this.activeMiniGame.rankings.map((r) => ({ ...r })),
          }
        : null,
      bonusAwards: this.bonusAwards.map((a) => ({ ...a })),
      feed: this.feed.map((f) => ({ ...f })),
      chat: this.chat.map((c) => ({ ...c })),
    };
  }

  private broadcastState(): void {
    this.callbacks.onBroadcast({ type: 'room_state', room: this.getSnapshot() });
  }

  public addGuest(
    playerId: string,
    rawName: unknown,
    rawCharId: unknown,
  ): { ok: true } | { ok: false; message: string } {
    const canJoinFinished =
      this.phase === 'party_finished' ||
      (this.mode === 'freeplay' && this.phase === 'minigame_results');

    if (this.phase !== 'lobby' && !canJoinFinished) {
      return {
        ok: false,
        message: '此考查班房間正在遊戲進行中，等本局結束後即可立刻加入！',
      };
    }

    if (this.players.length >= MAX_PLAYERS_PER_ROOM) {
      const botIndex = this.players.findIndex((p) => p.isBot);
      if (botIndex >= 0) {
        this.players.splice(botIndex, 1);
      } else {
        return { ok: false, message: '房間已滿 8 人，請開新房間！' };
      }
    }

    const name = sanitizeName(rawName, `考查班夥伴 ${this.players.length + 1}`);
    // 尊重每位真人剛在兩步驟報到中親手挑選的聖經人物，不偷偷替換
    const charId = sanitizeCharacterId(rawCharId, 'david');

    // 若團隊模式人數因真人加入超過目前編制上限，先換掉一名電腦或自動升級為 3v3 / 4v4
    if (isTeamFormat(this.matchFormat)) {
      const targetTotal = getTeamTargetTotal(this.matchFormat);
      if (this.players.length >= targetTotal) {
        const botIdx = this.players.findIndex((p) => p.isBot);
        if (botIdx >= 0) {
          this.players.splice(botIdx, 1);
        } else {
          const upgraded = fitTeamFormatForPlayerCount(this.matchFormat, this.players.length + 1);
          if (upgraded !== this.matchFormat) {
            this.matchFormat = upgraded;
            this.pushFeed(
              `🚩 人數增加，房間自動升級為「${MATCH_FORMAT_META[upgraded].label}」！`,
              'system',
            );
          }
        }
      }
    }

    const guest = this.createPlayerState(playerId, name, charId, false, false);
    this.players.push(guest);
    this.normalizeTeamsForFormat();
    this.pushFeed(
      canJoinFinished
        ? `👋 ${name} 扮演「${CHARACTERS_BY_ID[charId].name}」加入準備下一局！`
        : `👋 ${name} 扮演「${CHARACTERS_BY_ID[charId].name}」加入考查班房間！`,
      'system',
    );
    this.callbacks.onSendTo(playerId, {
      type: 'welcome',
      playerId,
      room: this.getSnapshot(),
    });
    this.broadcastState();
    return { ok: true };
  }

  public removePlayer(playerId: string): boolean {
    const idx = this.players.findIndex((p) => p.id === playerId);
    if (idx < 0) return false;
    const leaving = this.players[idx];
    this.players.splice(idx, 1);
    this.lastSkillCastAt.delete(playerId);
    this.lastChatAt.delete(playerId);
    this.roundSkillCasts.delete(playerId);
    this.roundBooksCount.delete(playerId);
    this.pushFeed(`🚪 ${leaving.name} 離開了房間。`, 'system');

    const remainingHumans = this.players.filter((p) => !p.isBot);
    if (remainingHumans.length === 0) {
      this.clearTimers();
      return true;
    }

    if (this.hostId === playerId) {
      this.hostId = remainingHumans[0].id;
      remainingHumans[0].isHost = true;
      this.pushFeed(`👑 ${remainingHumans[0].name} 接任為新房主！`, 'system');
    }

    // 防卡死處理：確保離線者不會凍結桌遊驚喜題、擲骰順序或小遊戲結算
    if (this.phase === 'board_turn') {
      const wasQuizOwner = this.board.pendingSurpriseQuiz?.playerId === playerId;
      if (wasQuizOwner) {
        this.board.pendingSurpriseQuiz = null;
      }

      if (idx < this.board.activeTurnIndex) {
        this.board.activeTurnIndex = Math.max(0, this.board.activeTurnIndex - 1);
      }

      if (this.board.activeTurnIndex >= this.players.length) {
        const nextGame = this.pickNextBoardMiniGame();
        this.selectedGameId = nextGame;
        this.phase = 'minigame_intro';
        this.pushFeed('🎮 本回合走步完成！準備進入聖經小遊戲！', 'star');
        this.broadcastState();
        return false;
      }

      this.broadcastState();
      this.scheduleBotBoardTurnIfNeeded();
      return false;
    }

    if (this.phase === 'minigame_playing') {
      this.checkMiniGameCompletion();
    }

    this.broadcastState();
    return false;
  }

  public handleAction(playerId: string, msg: ClientMessage): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return;

    switch (msg.type) {
      case 'update_player': {
        if (msg.name !== undefined) {
          player.name = sanitizeName(msg.name, player.name);
        }
        // 僅在大廳或局末結算等待下一局時允許換角
        const canEditChar =
          this.phase === 'lobby' ||
          this.phase === 'party_finished' ||
          (this.mode === 'freeplay' && this.phase === 'minigame_results');
        if (msg.characterId !== undefined && canEditChar) {
          player.characterId = sanitizeCharacterId(msg.characterId, player.characterId);
          player.shieldCharges = player.characterId === 'noah' ? 1 : 0;
        }
        this.broadcastState();
        break;
      }

      case 'configure_room': {
        if (playerId !== this.hostId || this.phase !== 'lobby') return;
        if (msg.mode) this.mode = sanitizePartyMode(msg.mode);
        if (msg.matchFormat) {
          const nextFormat = sanitizeMatchFormat(msg.matchFormat);
          if (isTeamFormat(nextFormat)) {
            const humanCount = this.players.filter((p) => !p.isBot).length;
            const fitted = fitTeamFormatForPlayerCount(nextFormat, humanCount);
            this.matchFormat = fitted;
            const maxTotal = getTeamTargetTotal(fitted);
            // 若原本補了過多電腦超過新賽制人數，先縮減多餘的電腦夥伴
            while (this.players.length > maxTotal) {
              const botIdx = [...this.players].reverse().findIndex((p) => p.isBot);
              if (botIdx < 0) break;
              this.players.splice(this.players.length - 1 - botIdx, 1);
            }
            this.normalizeTeamsForFormat();
            this.pushFeed(`🚩 已切換為「${MATCH_FORMAT_META[fitted].label}」（藍隊 vs 金隊）！`, 'system');
          } else {
            this.matchFormat = 'ffa';
            this.pushFeed('🏁 已切換為「個人賽」模式！', 'system');
          }
        }
        if (msg.selectedGameId) {
          this.selectedGameId = sanitizeMiniGameId(msg.selectedGameId, this.selectedGameId);
        }
        if (msg.maxRounds) {
          this.board.maxRounds = sanitizeBoardRounds(msg.maxRounds);
        }
        this.broadcastState();
        break;
      }

      case 'switch_team': {
        if (this.phase !== 'lobby' || !isTeamFormat(this.matchFormat)) return;
        const targetId =
          msg.targetPlayerId && playerId === this.hostId ? msg.targetPlayerId : playerId;
        const target = this.players.find((p) => p.id === targetId);
        if (!target) return;
        const destTeam = sanitizeTeamId(msg.team, 'blue');
        if (target.team === destTeam) return;
        const perTeam = getTeamTargetPerSide(this.matchFormat);
        const destCount = this.countTeamMembers(destTeam);
        if (destCount < perTeam) {
          target.team = destTeam;
        } else {
          // 目標隊滿員時，優先與該隊的一名電腦隊友互換；若由房主主動調整，也可與該隊非房主成員對調
          const swapCandidate =
            this.players.find((p) => p.team === destTeam && p.isBot) ??
            (playerId === this.hostId
              ? [...this.players]
                  .reverse()
                  .find((p) => p.team === destTeam && p.id !== target.id && !p.isHost) ??
                this.players.find((p) => p.team === destTeam && p.id !== target.id)
              : undefined);
          if (!swapCandidate) return;
          const prevTeam: TeamId = destTeam === 'blue' ? 'gold' : 'blue';
          swapCandidate.team = prevTeam;
          target.team = destTeam;
        }
        this.pushFeed(
          `${TEAM_META[destTeam].badge} ${target.name} 加入「${TEAM_META[destTeam].name}」！`,
          'system',
        );
        this.broadcastState();
        break;
      }

      case 'balance_teams': {
        if (playerId !== this.hostId || this.phase !== 'lobby' || !isTeamFormat(this.matchFormat)) {
          return;
        }
        this.rebalanceAllTeams();
        this.normalizeTeamsForFormat();
        this.pushFeed('⚖️ 房主已重新平均分配藍隊與金隊成員！', 'system');
        this.broadcastState();
        break;
      }

      case 'fill_bots': {
        if (playerId !== this.hostId || this.phase !== 'lobby') return;
        const defaultTarget = isTeamFormat(this.matchFormat)
          ? getTeamTargetTotal(this.matchFormat)
          : 4;
        const desired = Math.min(
          MAX_PLAYERS_PER_ROOM,
          Math.max(2, msg.targetCount ?? defaultTarget),
        );
        const usedChars = new Set(this.players.map((p) => p.characterId));
        let added = 0;
        while (this.players.length < desired) {
          const nextChar =
            CHARACTER_IDS.find((c) => !usedChars.has(c)) ??
            CHARACTER_IDS[this.players.length % CHARACTER_IDS.length];
          usedChars.add(nextChar);
          const botName = `${BOT_DISPLAY_NAMES[(this.players.length - 1) % BOT_DISPLAY_NAMES.length]}`;
          this.players.push(this.createPlayerState(uid('bot'), botName, nextChar, false, true));
          added++;
        }
        this.normalizeTeamsForFormat();
        if (added > 0) {
          this.pushFeed(`🤖 已補入 ${added} 位聖經 AI 夥伴同樂！`, 'system');
        }
        this.broadcastState();
        break;
      }

      case 'remove_bots': {
        if (playerId !== this.hostId || this.phase !== 'lobby') return;
        this.players = this.players.filter((p) => !p.isBot);
        this.pushFeed('已移除所有 AI 夥伴。', 'system');
        this.broadcastState();
        break;
      }

      case 'start_party': {
        if (playerId !== this.hostId || this.phase !== 'lobby') return;
        this.resetPartyProgress();
        if (isTeamFormat(this.matchFormat)) {
          this.normalizeTeamsForFormat();
          const targetTotal = getTeamTargetTotal(this.matchFormat);
          if (this.players.length < targetTotal) {
            this.handleAction(playerId, { type: 'fill_bots', targetCount: targetTotal });
          }
          this.normalizeTeamsForFormat();
          this.interleaveTeamTurnOrder();
        }
        if (this.mode === 'board') {
          if (this.players.length === 1) {
            this.handleAction(playerId, { type: 'fill_bots', targetCount: 4 });
          }
          this.phase = 'board_turn';
          this.pushFeed(
            isTeamFormat(this.matchFormat)
              ? `🚩 ${MATCH_FORMAT_META[this.matchFormat].label}開賽！藍隊 vs 金隊第 1 回合擲骰！`
              : '🎲 聖光旅途考查班開始！第 1 回合擲骰！',
            'star',
          );
          this.broadcastState();
          this.scheduleBotBoardTurnIfNeeded();
        } else {
          this.startMiniGame(this.selectedGameId);
        }
        break;
      }

      case 'roll_dice': {
        if (this.phase !== 'board_turn') return;
        if (this.board.pendingSurpriseQuiz) return;
        const activePlayer = this.players[this.board.activeTurnIndex];
        if (!activePlayer || activePlayer.id !== playerId) return;
        const choice = msg.diceChoice === 'character' ? 'character' : 'standard';
        this.executeDiceRoll(activePlayer, choice);
        break;
      }

      case 'answer_surprise_quiz': {
        if (this.phase !== 'board_turn' || !this.board.pendingSurpriseQuiz) return;
        if (this.board.pendingSurpriseQuiz.playerId !== playerId) return;
        const card = BOARD_SURPRISE_CARDS.find((c) => c.id === this.board.pendingSurpriseQuiz?.cardId);
        this.board.pendingSurpriseQuiz = null;
        const opt = msg.optionIndex === 0 || msg.optionIndex === 1 ? msg.optionIndex : -1;
        if (card && card.quizAnswerIndex === opt) {
          player.dust += card.value;
          player.booksExplored += 1;
          this.pushFeed(`📖 ${player.name} 答對精讀本驚喜題，贏得 +${card.value} 星塵！`, 'blessing');
        } else {
          player.dust += 2;
          player.booksExplored += 1;
          this.pushFeed(`💡 ${player.name} 完成精讀本小挑戰，收穫鼓勵獎 +2 星塵！`, 'system');
        }
        this.advanceBoardTurnOrStartMiniGame();
        break;
      }

      case 'launch_minigame': {
        if (playerId !== this.hostId || this.phase !== 'minigame_intro') return;
        const nextId = msg.gameId
          ? sanitizeMiniGameId(msg.gameId, this.selectedGameId)
          : this.pickNextBoardMiniGame();
        this.startMiniGame(nextId);
        break;
      }

      case 'minigame_progress': {
        if (this.phase !== 'minigame_playing' || !this.activeMiniGame) return;
        const rawNext = clampScore(msg.score, MAX_SCORE_PER_MINIGAME);
        // 防作弊：單次更新分數跳躍不可超過合理上限
        if (rawNext > player.roundMiniGameScore) {
          const capped = Math.min(
            MAX_SCORE_PER_MINIGAME,
            player.roundMiniGameScore + MAX_SCORE_JUMP_PER_UPDATE,
            rawNext,
          );
          player.roundMiniGameScore = capped;
        }
        player.roundProgress = clampProgress(msg.progress);
        if (typeof msg.combo === 'number' && Number.isFinite(msg.combo) && msg.combo > player.bestCombo) {
          player.bestCombo = Math.min(60, Math.round(msg.combo));
        }
        if (typeof msg.booksExploredDelta === 'number' && msg.booksExploredDelta > 0) {
          const currentRoundBooks = this.roundBooksCount.get(playerId) ?? 0;
          const allowed = Math.max(0, MAX_BOOKS_DELTA_PER_ROUND - currentRoundBooks);
          const add = Math.min(allowed, Math.min(5, Math.round(msg.booksExploredDelta)));
          if (add > 0) {
            player.booksExplored += add;
            this.roundBooksCount.set(playerId, currentRoundBooks + add);
          }
        }
        if (msg.finished) {
          player.roundMiniGameDone = true;
        }
        this.checkMiniGameCompletion();
        this.broadcastState();
        break;
      }

      case 'trigger_skill': {
        if (this.phase !== 'minigame_playing') return;
        this.handleCharacterSkill(player, msg.skillType);
        break;
      }

      case 'continue_after_minigame': {
        if (playerId !== this.hostId) return;
        if (this.phase !== 'minigame_results') return;

        if (this.mode === 'board') {
          if (this.board.currentRound >= this.board.maxRounds) {
            this.finishBoardParty();
          } else {
            this.board.currentRound += 1;
            this.board.activeTurnIndex = 0;
            this.board.lastDiceEvent = null;
            this.phase = 'board_turn';
            this.pushFeed(`🎲 進入第 ${this.board.currentRound}/${this.board.maxRounds} 回合！`, 'star');
            this.broadcastState();
            this.scheduleBotBoardTurnIfNeeded();
          }
        } else {
          const nextId = msg.nextGameId
            ? sanitizeMiniGameId(msg.nextGameId, this.selectedGameId)
            : this.selectedGameId;
          this.selectedGameId = nextId;
          this.startMiniGame(nextId);
        }
        break;
      }

      case 'send_chat': {
        const text = sanitizeChatText(msg.text);
        if (!text) return;
        const now = Date.now();
        const prev = this.lastChatAt.get(playerId) ?? 0;
        if (now - prev < CHAT_COOLDOWN_MS) return;
        this.lastChatAt.set(playerId, now);

        const entry: ChatMessage = {
          id: uid('chat'),
          ts: now,
          playerId: player.id,
          playerName: player.name,
          characterId: player.characterId,
          text,
        };
        this.chat = [...this.chat, entry].slice(-MAX_CHAT_HISTORY);
        this.broadcastState();
        break;
      }

      case 'return_to_lobby': {
        if (playerId !== this.hostId) return;
        this.clearTimers();
        this.phase = 'lobby';
        this.activeMiniGame = null;
        this.bonusAwards = [];
        this.broadcastState();
        break;
      }

      default:
        break;
    }
  }

  private resetPartyProgress(): void {
    this.clearTimers();
    this.bonusAwards = [];
    this.activeMiniGame = null;
    this.lastSkillCastAt.clear();
    this.roundSkillCasts.clear();
    this.roundBooksCount.clear();
    this.board.currentRound = 1;
    this.board.activeTurnIndex = 0;
    this.board.lastDiceEvent = null;
    this.board.pendingSurpriseQuiz = null;
    this.board.playedMiniGames = [];
    this.board.starTileIndex =
      STAR_CANDIDATE_TILES[Math.floor(Math.random() * STAR_CANDIDATE_TILES.length)];

    for (const p of this.players) {
      p.stars = 0;
      p.dust = 6;
      p.boardTile = 0;
      p.shieldCharges = p.characterId === 'noah' ? 1 : 0;
      p.totalMiniGameScore = 0;
      p.roundMiniGameScore = 0;
      p.roundMiniGameDone = false;
      p.roundProgress = 0;
      p.booksExplored = 0;
      p.bestCombo = 0;
      p.diceTotalSteps = 0;
    }
  }

  /** 統一結算經過起點與經過聖光之星獎勵（包含擲骰、忠僕祝福與順風跳躍！） */
  private applyStepPassRewards(
    player: PlayerState,
    stepResult: StepAdvanceResult,
    movedSteps: number,
    notes: string[],
  ): boolean {
    let claimedStar = false;
    if (stepResult.passedStart && movedSteps > 0) {
      player.dust += 3;
      notes.push('經過伊甸起點 +3 星塵');
    }
    if (stepResult.reachedStar) {
      const claim = tryClaimStar(player.dust);
      if (claim.claimed) {
        player.dust = claim.remainingDust;
        player.stars += 1;
        claimedStar = true;
        this.board.starTileIndex = pickNextStarTile(this.board.starTileIndex);
        notes.push('🌟 點亮 1 顆聖光之星！');
        this.pushFeed(`🌟 太棒了！${player.name} 點亮了 1 顆聖光之星！`, 'star');
      } else {
        notes.push('經過聖光之星（滿 10 星塵即可點亮）');
      }
    }
    return claimedStar;
  }

  private executeDiceRoll(player: PlayerState, choice: 'standard' | 'character'): void {
    const { face } = rollDiceFace(player.characterId, choice);
    const fromTile = player.boardTile;

    if (face.bonusDust) {
      player.dust += face.bonusDust;
    }
    if (face.grantShield) {
      player.shieldCharges = Math.min(2, player.shieldCharges + 1);
    }

    const stepResult = advanceBoardPosition(fromTile, face.steps, this.board.starTileIndex);
    player.boardTile = stepResult.newTile;
    player.diceTotalSteps += face.steps;

    const landedTile = BOARD_TILES[stepResult.newTile];
    const notes: string[] = [];

    if (face.bonusDust) notes.push(`特色骰贈 +${face.bonusDust} 星塵`);
    if (face.grantShield) notes.push('獲得彩虹護盾');

    let claimedStar = this.applyStepPassRewards(player, stepResult, face.steps, notes);

    // 處理落點格子效果
    let waitForQuiz = false;
    if (landedTile.kind === 'grace') {
      player.dust += 3;
      notes.push('恩典格 +3 星塵');
    } else if (landedTile.kind === 'harmony') {
      for (const p of this.players) p.dust += 2;
      notes.push('全體同樂格：全員 +2 星塵！');
    } else if (landedTile.kind === 'blessing') {
      const bonusStep = advanceBoardPosition(player.boardTile, 2, this.board.starTileIndex);
      player.boardTile = bonusStep.newTile;
      player.diceTotalSteps += 2;
      notes.push('忠僕祝福：順風多前進 2 格！');
      if (this.applyStepPassRewards(player, bonusStep, 2, notes)) {
        claimedStar = true;
      }
    } else if (landedTile.kind === 'surprise') {
      const card = BOARD_SURPRISE_CARDS[Math.floor(Math.random() * BOARD_SURPRISE_CARDS.length)];
      if (card.effect === 'quiz' && !player.isBot) {
        this.board.pendingSurpriseQuiz = { playerId: player.id, cardId: card.id };
        notes.push(`觸發驚喜問答：${card.title}`);
        waitForQuiz = true;
      } else if (card.effect === 'dust' || card.effect === 'quiz') {
        const gain = card.effect === 'quiz' ? 4 : card.value;
        player.dust += gain;
        notes.push(`${card.title}（+${gain} 星塵）`);
      } else if (card.effect === 'shield') {
        player.shieldCharges = Math.min(2, player.shieldCharges + 1);
        notes.push(`${card.title}（獲得護盾）`);
      } else if (card.effect === 'jump') {
        const jumpRes = advanceBoardPosition(player.boardTile, card.value, this.board.starTileIndex);
        player.boardTile = jumpRes.newTile;
        player.diceTotalSteps += card.value;
        notes.push(`${card.title}（再跳 ${card.value} 格）`);
        if (this.applyStepPassRewards(player, jumpRes, card.value, notes)) {
          claimedStar = true;
        }
      }
    }

    const summary = notes.length > 0 ? notes.join(' ・ ') : `穩健抵達「${landedTile.name}」`;
    this.board.lastDiceEvent = {
      id: uid('dice'),
      playerId: player.id,
      playerName: player.name,
      characterId: player.characterId,
      diceChoice: choice,
      faceLabel: face.label,
      steps: face.steps,
      fromTile,
      toTile: player.boardTile,
      tileName: BOARD_TILES[player.boardTile].name,
      summary,
      claimedStar,
    };
    this.pushFeed(`🎲 ${player.name} 擲出 ${face.label} → ${summary}`, claimedStar ? 'star' : 'blessing');

    if (waitForQuiz) {
      this.broadcastState();
      return;
    }

    this.advanceBoardTurnOrStartMiniGame();
  }

  private advanceBoardTurnOrStartMiniGame(): void {
    const nextIdx = this.board.activeTurnIndex + 1;
    if (nextIdx >= this.players.length) {
      const nextGame = this.pickNextBoardMiniGame();
      this.selectedGameId = nextGame;
      this.phase = 'minigame_intro';
      this.pushFeed('🎮 全員走步完成！準備進入本回合聖經小遊戲對決！', 'star');
      this.broadcastState();
      return;
    }

    this.board.activeTurnIndex = nextIdx;
    this.broadcastState();
    this.scheduleBotBoardTurnIfNeeded();
  }

  private scheduleBotBoardTurnIfNeeded(): void {
    if (this.botActionTimer) {
      clearTimeout(this.botActionTimer);
      this.botActionTimer = null;
    }
    if (this.phase !== 'board_turn' || this.board.pendingSurpriseQuiz) return;
    const active = this.players[this.board.activeTurnIndex];
    if (!active || !active.isBot) return;

    this.botActionTimer = setTimeout(() => {
      this.botActionTimer = null;
      if (this.phase !== 'board_turn') return;
      const current = this.players[this.board.activeTurnIndex];
      if (!current || !current.isBot) return;
      const useCustom = Math.random() < 0.65 ? 'character' : 'standard';
      this.executeDiceRoll(current, useCustom);
    }, 550);
  }

  private pickNextBoardMiniGame(): MiniGameId {
    const unplayed = MINI_GAME_IDS.filter((id) => !this.board.playedMiniGames.includes(id));
    const pool = unplayed.length > 0 ? unplayed : MINI_GAME_IDS;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (!this.board.playedMiniGames.includes(chosen)) {
      this.board.playedMiniGames.push(chosen);
    }
    return chosen;
  }

  private startMiniGame(gameId: MiniGameId): void {
    this.clearTimers();
    this.selectedGameId = gameId;
    this.lastSkillCastAt.clear();
    this.roundSkillCasts.clear();
    this.roundBooksCount.clear();
    const durationSec =
      this.mode === 'board' ? BOARD_MINI_GAME_DURATION[gameId] : MINI_GAME_DURATION[gameId];

    for (const p of this.players) {
      p.roundMiniGameScore = 0;
      p.roundMiniGameDone = false;
      p.roundProgress = 0;
    }

    this.activeMiniGame = {
      gameId,
      seed: Math.floor(Math.random() * 1_000_000_000),
      durationSec,
      remainingSec: durationSec,
      rankings: [],
    };
    this.phase = 'minigame_playing';
    this.broadcastState();

    this.miniGameTick = setInterval(() => {
      if (!this.activeMiniGame || this.phase !== 'minigame_playing') {
        this.clearTimers();
        return;
      }
      this.activeMiniGame.remainingSec = Math.max(0, this.activeMiniGame.remainingSec - 1);

      for (const p of this.players) {
        if (!p.isBot || p.roundMiniGameDone) continue;
        const elapsedRatio =
          (this.activeMiniGame.durationSec - this.activeMiniGame.remainingSec) /
          this.activeMiniGame.durationSec;
        const skillFactor = 0.78 + CHARACTERS_BY_ID[p.characterId].stats.wisdom * 0.05;
        if (Math.random() < 0.42 * skillFactor) {
          const pts = 50 + Math.floor(Math.random() * 85);
          p.roundMiniGameScore += pts;
          p.booksExplored += 1;
          p.bestCombo = Math.max(p.bestCombo, 2 + Math.floor(Math.random() * 4));
        }
        p.roundProgress = Math.min(98, Math.round(elapsedRatio * 100));
      }

      if (this.activeMiniGame.remainingSec <= 0) {
        this.finalizeMiniGame();
      } else {
        this.broadcastState();
      }
    }, 1000);
  }

  private checkMiniGameCompletion(): void {
    const humans = this.players.filter((p) => !p.isBot);
    if (humans.length > 0 && humans.every((h) => h.roundMiniGameDone)) {
      this.finalizeMiniGame();
    }
  }

  private finalizeMiniGame(): void {
    if (!this.activeMiniGame) return;
    this.clearTimers();

    const sorted = [...this.players].sort((a, b) => b.roundMiniGameScore - a.roundMiniGameScore);
    const teamMode = isTeamFormat(this.matchFormat);
    const teamStanding = teamMode ? computeMiniGameTeamStanding(this.players) : null;

    const rankings: MiniGameRanking[] = sorted.map((p, idx) => {
      const rank = idx + 1;
      let dustEarned = rewardDustForRank(rank);
      if (teamMode && teamStanding) {
        if (teamStanding.winner === 'tie') {
          dustEarned += 2;
        } else if (p.team === teamStanding.winner) {
          dustEarned += 3;
        }
      }
      p.dust += dustEarned;
      p.totalMiniGameScore += p.roundMiniGameScore;
      p.roundMiniGameDone = true;
      p.roundProgress = 100;
      return {
        playerId: p.id,
        name: p.name,
        characterId: p.characterId,
        team: p.team,
        score: p.roundMiniGameScore,
        rank,
        dustEarned,
      };
    });

    this.activeMiniGame.rankings = rankings;
    this.phase = 'minigame_results';
    if (teamMode && teamStanding) {
      if (teamStanding.winner === 'tie') {
        this.pushFeed(
          `🤝 本輪團隊平手（藍隊 ${teamStanding.blue.totalScore} vs 金隊 ${teamStanding.gold.totalScore}），全員各得 +2 ✨ 團隊獎勵！`,
          'star',
        );
      } else {
        const winMeta = TEAM_META[teamStanding.winner];
        this.pushFeed(
          `🏆 ${winMeta.badge} ${winMeta.name}勝出（藍隊 ${teamStanding.blue.totalScore} vs 金隊 ${teamStanding.gold.totalScore}），全隊加贈 +3 ✨！`,
          'star',
        );
      }
    } else if (rankings[0]) {
      this.pushFeed(
        `🏆 本輪冠軍：${rankings[0].name}（${rankings[0].score} 分，贏得 +${rankings[0].dustEarned} 星塵）！`,
        'star',
      );
    }
    this.broadcastState();
  }

  private handleCharacterSkill(caster: PlayerState, requestedSkillType: SkillEffectType): void {
    const char = CHARACTERS_BY_ID[caster.characterId];
    // 安全防偽：只允許施放玩家所選聖經角色自己的專屬技能
    if (requestedSkillType !== char.skill.type) return;

    // 速率限制與次數上限：防止惡意洗頻干擾對手
    const now = Date.now();
    const prevCast = this.lastSkillCastAt.get(caster.id) ?? 0;
    const castCount = this.roundSkillCasts.get(caster.id) ?? 0;
    if (now - prevCast < SKILL_COOLDOWN_MS || castCount >= MAX_SKILLS_PER_ROUND) {
      return;
    }
    this.lastSkillCastAt.set(caster.id, now);
    this.roundSkillCasts.set(caster.id, castCount + 1);

    if (char.skill.type === 'shield') {
      caster.shieldCharges = Math.min(2, caster.shieldCharges + 1);
      if (isTeamFormat(this.matchFormat)) {
        const teammate = this.players.find(
          (p) => p.id !== caster.id && p.team === caster.team && p.shieldCharges < 2,
        );
        if (teammate) {
          teammate.shieldCharges = Math.min(2, teammate.shieldCharges + 1);
          this.pushFeed(
            `🛡️ ${caster.name}（${char.name}）開啟「${char.skill.name}」，同時庇護了隊友 ${teammate.name}！`,
            'skill',
          );
          this.broadcastState();
          return;
        }
      }
      this.pushFeed(`🛡️ ${caster.name}（${char.name}）開啟「${char.skill.name}」！`, 'skill');
      this.broadcastState();
      return;
    }

    const disruptionMap: Partial<Record<SkillEffectType, DisruptionKind>> = {
      scroll_peek: 'scroll_peek',
      bubble_shuffle: 'bubble_shuffle',
      slow_time: 'harp_notes',
    };
    const disruption = disruptionMap[char.skill.type];

    if (disruption) {
      const opponents = this.players
        .filter((p) => {
          if (p.id === caster.id) return false;
          // 團隊模式下絕不誤傷隊友，只干擾敵隊最高分成員
          if (isTeamFormat(this.matchFormat)) {
            return p.team !== caster.team;
          }
          return true;
        })
        .sort((a, b) => b.roundMiniGameScore - a.roundMiniGameScore);
      const target = opponents[0];
      if (target) {
        if (target.shieldCharges > 0) {
          target.shieldCharges -= 1;
          this.pushFeed(
            `🌈 ${target.name} 的彩虹護盾擋下了 ${caster.name} 的「${char.skill.name}」！`,
            'blessing',
          );
          if (!target.isBot) {
            this.callbacks.onSendTo(target.id, {
              type: 'incoming_disruption',
              fromName: caster.name,
              fromCharacterId: caster.characterId,
              kind: disruption,
              blockedByShield: true,
            });
          }
        } else {
          this.pushFeed(
            `✨ ${caster.name}（${char.name}）對 ${target.name} 發動趣味互動「${char.skill.name}」！`,
            'skill',
          );
          if (!target.isBot) {
            this.callbacks.onSendTo(target.id, {
              type: 'incoming_disruption',
              fromName: caster.name,
              fromCharacterId: caster.characterId,
              kind: disruption,
              blockedByShield: false,
            });
          }
        }
      } else {
        this.pushFeed(`✨ ${caster.name}（${char.name}）發動「${char.skill.name}」！`, 'skill');
      }
    } else {
      this.pushFeed(`⚡ ${caster.name}（${char.name}）發動「${char.skill.name}」！`, 'skill');
    }

    this.broadcastState();
  }

  private finishBoardParty(): void {
    this.clearTimers();
    const awards = computeBonusAwards(this.players);
    this.bonusAwards = awards;
    for (const award of awards) {
      const winner = this.players.find((p) => p.id === award.playerId);
      if (winner) winner.stars += 1;
    }
    this.phase = 'party_finished';
    if (isTeamFormat(this.matchFormat)) {
      const boardStanding = computeBoardTeamStanding(this.players);
      if (boardStanding.winner === 'tie') {
        this.pushFeed(
          `👑 團隊考查班平分秋色！藍隊與金隊同獲 ⭐ ${boardStanding.blue.totalStars} 顆聖光之星！`,
          'star',
        );
      } else {
        const winMeta = TEAM_META[boardStanding.winner];
        const winSide = boardStanding[boardStanding.winner];
        this.pushFeed(
          `👑 團隊總冠軍：${winMeta.badge} ${winMeta.name}（⭐ ${winSide.totalStars} 顆星・✨ ${winSide.totalDust} 星塵）！`,
          'star',
        );
      }
    } else {
      const champ = [...this.players].sort(
        (a, b) => b.stars - a.stars || b.dust - a.dust || b.totalMiniGameScore - a.totalMiniGameScore,
      )[0];
      if (champ) {
        this.pushFeed(`👑 聖光旅途考查班總冠軍：${champ.name}（⭐ ${champ.stars} 顆星）！`, 'star');
      }
    }
    this.broadcastState();
  }
}
