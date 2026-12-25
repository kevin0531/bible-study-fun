import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bug,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dices,
  ExternalLink,
  Home,
  MessageCircle,
  QrCode,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BOARD_ROUND_OPTIONS,
  BoardRoundCount,
  HubSnapshot,
  MATCH_FORMAT_OPTIONS,
  MatchFormat,
  MAX_ACTIVE_ROOMS,
  MiniGameId,
  PartyMode,
  RoomSnapshot,
  ServerMessage,
} from '../shared/protocol';
import { buildLeaderboardEntriesFromRoom, getTodayDateKey } from '../shared/leaderboard';
import { buildRoomDirectoryItem } from '../shared/roomDirectory';
import {
  MATCH_FORMAT_META,
  TEAM_META,
  computeMiniGameTeamStanding,
  isTeamFormat,
  resolvePlayerTeam,
} from '../shared/teamUtils';
import { PartyBoardView } from './board/PartyBoardView';
import { BibleCodexModal } from './components/BibleCodexModal';
import { BugReportModal } from './components/BugReportModal';
import { CharacterAvatar } from './components/CharacterAvatar';
import { CharacterRosterModal } from './components/CharacterRosterModal';
import { DailyLeaderboardCard } from './components/DailyLeaderboardCard';
import { LobbyRoom } from './components/LobbyRoom';
import { MainLobbyHub } from './components/MainLobbyHub';
import { MatchSummaryModal } from './components/MatchSummaryModal';
import { RoomChatPanel } from './components/RoomChatPanel';
import {
  MultiplayerSetupIntent,
  MultiplayerSetupModal,
} from './components/MultiplayerSetupModal';
import { STUDY_BIBLE_INDEX_URL } from './data/bibleBooks';
import { CHARACTERS, CharacterId, SkillEffectType } from './data/characters';
import {
  MINI_GAME_REGISTRY,
  MINI_GAMES_BY_ID,
  UPCOMING_MINI_GAMES,
} from './minigames/registry';
import type { ActiveDisruption, MiniGameCategory, MiniGameProgressPayload } from './minigames/types';
import { HubStatus, MainHubClient } from './network/hubClient';
import { ConnectionStatus, PartyTransportClient } from './network/multiplayerClient';
import { partyAudio } from './utils/audio';
import { LocalPlayerProfile, loadLocalProfile, saveLocalProfile } from './utils/storage';

export function App() {
  const [profile, setProfile] = useState<LocalPlayerProfile>(() => loadLocalProfile());
  const [boardRounds, setBoardRounds] = useState<BoardRoundCount>(3);
  const [homeMatchFormat, setHomeMatchFormat] = useState<MatchFormat>('ffa');
  const [joinCodeInput, setJoinCodeInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 6);
  });
  const [qrInviteBannerCode, setQrInviteBannerCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 6);
  });

  const [connStatus, setConnStatus] = useState<ConnectionStatus>('disconnected');
  const [hubStatus, setHubStatus] = useState<HubStatus>('connecting');
  const [hub, setHub] = useState<HubSnapshot>(() => ({
    rooms: [],
    chat: [],
    leaderboard: [],
    dateKey: getTodayDateKey(),
    onlineCount: 1,
  }));
  const [myPlayerId, setMyPlayerId] = useState('');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [incomingDisruption, setIncomingDisruption] = useState<ActiveDisruption | null>(null);

  const [showRoster, setShowRoster] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [showBugReport, setShowBugReport] = useState(false);
  const [showRoomChat, setShowRoomChat] = useState(false);
  const [readChatCount, setReadChatCount] = useState(0);
  const [showcaseIdx, setShowcaseIdx] = useState(0);
  const [shelfFilter, setShelfFilter] = useState<'all' | MiniGameCategory>('all');

  // 多人開房／掃碼進房兩步驟精靈（先選聖經人物 → 再自行輸入暱稱）
  const [setupIntent, setSetupIntent] = useState<MultiplayerSetupIntent | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const scannedCode = (params.get('room') || '').toUpperCase().slice(0, 6);
    if (!scannedCode) return null;
    return {
      action: 'join',
      roomCode: scannedCode,
      headingLabel: `掃碼加入考查班房間 ${scannedCode}`,
    };
  });

  const clientRef = useRef<PartyTransportClient | null>(null);
  const hubRef = useRef<MainHubClient | null>(null);
  const publishedCodeRef = useRef<string | null>(null);
  const lastSubmittedResultKeyRef = useRef<string>('');

  // 啟動大廳主中樞（負責「大廳主聊天室」與「即時各房間狀態看板」）
  useEffect(() => {
    const hubClient = new MainHubClient(setHub, setHubStatus);
    hubRef.current = hubClient;
    hubClient.connect();

    const handlePageExit = () => {
      if (publishedCodeRef.current) {
        hubClient.unpublishRoom(publishedCodeRef.current);
        publishedCodeRef.current = null;
      }
      hubClient.disconnect();
      clientRef.current?.disconnect();
    };
    window.addEventListener('beforeunload', handlePageExit);

    return () => {
      window.removeEventListener('beforeunload', handlePageExit);
      handlePageExit();
      hubRef.current = null;
    };
  }, []);

  // 當本端擔任多人房主時，自動將房間即時狀態（等待中／遊戲中／剛結束）同步給大廳看板
  useEffect(() => {
    const hubClient = hubRef.current;
    if (!hubClient) return;

    const isHostingPublicRoom =
      Boolean(room) && room!.code !== 'SOLO' && room!.hostId === myPlayerId;

    if (!isHostingPublicRoom) {
      if (publishedCodeRef.current) {
        hubClient.unpublishRoom(publishedCodeRef.current);
        publishedCodeRef.current = null;
      }
      return;
    }

    const activeRoom = room!;
    const pushRoomStatus = () => {
      hubClient.publishRoom(buildRoomDirectoryItem(activeRoom));
    };
    publishedCodeRef.current = activeRoom.code;
    pushRoomStatus();

    const hb = window.setInterval(pushRoomStatus, 15_000);
    return () => window.clearInterval(hb);
  }, [room, myPlayerId]);

  // 每次小遊戲結算或大富翁終局時，自動將真人玩家成績登錄「每日高分排行榜 TOP 6」
  useEffect(() => {
    if (!room || room.phase === 'lobby') {
      lastSubmittedResultKeyRef.current = '';
      return;
    }
    if (room.phase !== 'minigame_results' && room.phase !== 'party_finished') return;

    const matchKey =
      room.phase === 'minigame_results'
        ? `${room.code}:mg:${room.activeMiniGame?.gameId ?? ''}:${room.activeMiniGame?.seed ?? 0}`
        : `${room.code}:board:${room.board.currentRound}:${room.players
            .filter((p) => !p.isBot)
            .map((p) => `${p.id}:${p.totalMiniGameScore}:${p.stars}:${p.dust}`)
            .join('|')}`;

    if (matchKey === lastSubmittedResultKeyRef.current) return;
    lastSubmittedResultKeyRef.current = matchKey;

    const myIpHash = hubRef.current?.getClientIpHash();
    const playerIpMap = myPlayerId && myIpHash ? { [myPlayerId]: myIpHash } : undefined;
    const entries = buildLeaderboardEntriesFromRoom(
      room,
      getTodayDateKey(),
      Date.now(),
      playerIpMap,
    );
    if (entries.length > 0) {
      hubRef.current?.submitScores(entries);
    }

    if (room.phase === 'party_finished') {
      const me = room.players.find((p) => p.id === myPlayerId);
      if (me && me.stars > 0) {
        setProfile((prev) => ({
          ...prev,
          totalStarsEarned: prev.totalStarsEarned + me.stars,
          gamesPlayed: prev.gamesPlayed + 1,
        }));
      }
    }
  }, [room, myPlayerId]);

  useEffect(() => {
    partyAudio.setMuted(profile.soundMuted);
    saveLocalProfile(profile);
  }, [profile]);

  useEffect(() => {
    if (!errorToast) return;
    const t = window.setTimeout(() => setErrorToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [errorToast]);

  const handleServerMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === 'welcome') {
      setMyPlayerId(msg.playerId);
      setRoom(msg.room);
      setQrInviteBannerCode('');
      setSetupIntent(null);
    } else if (msg.type === 'room_state') {
      setRoom(msg.room);
      if (msg.room.phase !== 'minigame_playing') {
        setIncomingDisruption(null);
      }
      if (msg.room.phase === 'party_finished') {
        partyAudio.playStarFanfare();
      }
    } else if (msg.type === 'incoming_disruption') {
      setIncomingDisruption({
        id: Date.now() + Math.random(),
        fromName: msg.fromName,
        fromCharacterId: msg.fromCharacterId,
        kind: msg.kind,
        blockedByShield: msg.blockedByShield,
      });
    } else if (msg.type === 'error') {
      setErrorToast(msg.message);
    }
  }, []);

  const ensureClient = useCallback(() => {
    if (!clientRef.current) {
      clientRef.current = new PartyTransportClient(handleServerMessage, setConnStatus);
    }
    return clientRef.current;
  }, [handleServerMessage]);

  useEffect(() => {
    if (!room) {
      setShowRoomChat(false);
      setReadChatCount(0);
      return;
    }
    if (room.phase === 'lobby' || showRoomChat) {
      setReadChatCount(room.chat.length);
    }
  }, [room, showRoomChat]);

  const unreadChatCount =
    room && room.phase !== 'lobby' && !showRoomChat
      ? Math.max(0, room.chat.length - readChatCount)
      : 0;

  const handleSendChat = useCallback((text: string) => {
    clientRef.current?.send({ type: 'send_chat', text });
  }, []);

  const handleSendHubChat = useCallback((senderName: string, text: string) => {
    hubRef.current?.sendChat(senderName, text);
    if (senderName && senderName !== '考查班訪客') {
      setProfile((p) => ({ ...p, name: senderName.slice(0, 14) }));
    }
  }, []);

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const showcaseChar = CHARACTERS[showcaseIdx] ?? CHARACTERS[0];

  const handleSelectCharacter = (characterId: CharacterId) => {
    setProfile((prev) => ({
      ...prev,
      characterId,
      unlockedCharacterIds: prev.unlockedCharacterIds.includes(characterId)
        ? prev.unlockedCharacterIds
        : [...prev.unlockedCharacterIds, characterId],
    }));
    if (room && clientRef.current) {
      clientRef.current.send({ type: 'update_player', characterId });
    }
  };

  /** 單人開桌／練習同樣先進入「選聖經人物 → 輸入名字」兩步驟報到 */
  const openSoloWizard = (mode: PartyMode, gameId: MiniGameId = 'trait-link-match') => {
    partyAudio.unlock();
    partyAudio.playTap();
    const gameName = MINI_GAMES_BY_ID[gameId]?.shortTitle ?? '聖經小遊戲';
    setSetupIntent({
      action: 'solo',
      mode,
      gameId,
      headingLabel:
        mode === 'board'
          ? `單人開桌・聖光旅途大富翁（${boardRounds} 回合）`
          : `單人練習・${gameName}`,
    });
  };

  /** 進入多人開房前，一律先請玩家「挑選聖經人物 → 自行輸入暱稱」 */
  const openCreateRoomWizard = (mode: PartyMode, gameId: MiniGameId = 'trait-link-match') => {
    if (hub.rooms.length >= MAX_ACTIVE_ROOMS) {
      setErrorToast(
        `目前已達公開房間上限（${MAX_ACTIVE_ROOMS} 間），歡迎直接在下方「即時房間動態」選角加入現有房間！`,
      );
      return;
    }
    partyAudio.unlock();
    partyAudio.playTap();
    const gameName = MINI_GAMES_BY_ID[gameId]?.shortTitle ?? '聖經小遊戲';
    setSetupIntent({
      action: 'create',
      mode,
      gameId,
      headingLabel:
        mode === 'board'
          ? `建立多人桌遊房（${boardRounds} 回合）`
          : `建立多人房・${gameName}`,
    });
  };

  /** 加入房間前同樣引導「先挑選聖經人物 → 自行輸入暱稱」 */
  const openJoinRoomWizard = (e?: React.FormEvent, explicitCode?: string) => {
    e?.preventDefault();
    const code = (explicitCode ?? joinCodeInput).trim().toUpperCase();
    if (!code || !/^[A-Z0-9]{4,6}$/.test(code)) {
      setErrorToast('請輸入正確的 4～6 碼英數房間代碼！');
      return;
    }
    partyAudio.unlock();
    partyAudio.playTap();
    setSetupIntent({
      action: 'join',
      roomCode: code,
      headingLabel: `加入考查班房間 ${code}`,
    });
  };

  const handleConfirmMultiplayerSetup = ({
    characterId,
    nickname,
  }: {
    characterId: CharacterId;
    nickname: string;
  }) => {
    if (!setupIntent) return;
    const currentIntent = setupIntent;
    setSetupIntent(null);

    setProfile((prev) => ({
      ...prev,
      name: nickname,
      characterId,
      gamesPlayed: currentIntent.action === 'solo' ? prev.gamesPlayed + 1 : prev.gamesPlayed,
      unlockedCharacterIds: prev.unlockedCharacterIds.includes(characterId)
        ? prev.unlockedCharacterIds
        : [...prev.unlockedCharacterIds, characterId],
    }));

    const client = ensureClient();

    if (currentIntent.action === 'solo') {
      client.startLocalSolo(
        {
          type: 'create_room',
          mode: currentIntent.mode ?? 'board',
          matchFormat: homeMatchFormat,
          selectedGameId: (currentIntent.gameId as MiniGameId) ?? 'trait-link-match',
          maxRounds: boardRounds,
          player: {
            name: nickname,
            characterId,
          },
        },
        true,
      );
      return;
    }

    client.useMultiplayerTransport();
    client.connect();

    if (currentIntent.action === 'create') {
      if (hub.rooms.length >= MAX_ACTIVE_ROOMS) {
        setErrorToast(
          `目前已達公開房間上限（${MAX_ACTIVE_ROOMS} 間），請先加入現有房間或稍後再試！`,
        );
        return;
      }
      client.send({
        type: 'create_room',
        mode: currentIntent.mode ?? 'board',
        matchFormat: homeMatchFormat,
        selectedGameId: (currentIntent.gameId as MiniGameId) ?? 'trait-link-match',
        maxRounds: boardRounds,
        player: {
          name: nickname,
          characterId,
        },
      });
    } else if (currentIntent.roomCode) {
      client.send({
        type: 'join_room',
        code: currentIntent.roomCode,
        player: {
          name: nickname,
          characterId,
        },
      });
    }
  };

  const handleLeaveToHome = () => {
    if (publishedCodeRef.current) {
      hubRef.current?.unpublishRoom(publishedCodeRef.current);
      publishedCodeRef.current = null;
    }
    clientRef.current?.send({ type: 'leave_room' });
    clientRef.current?.disconnect();
    setRoom(null);
    setIncomingDisruption(null);
  };

  const handleMiniGameProgress = useCallback((payload: MiniGameProgressPayload) => {
    clientRef.current?.send({
      type: 'minigame_progress',
      score: payload.score,
      progress: payload.progress,
      combo: payload.combo,
      booksExploredDelta: payload.booksExploredDelta,
      finished: payload.finished,
    });

    if (payload.exploredBookId) {
      const bookId = payload.exploredBookId;
      setProfile((prev) =>
        prev.exploredBookIds.includes(bookId)
          ? prev
          : { ...prev, exploredBookIds: [...prev.exploredBookIds, bookId] },
      );
    }
  }, []);

  const handleTriggerSkill = useCallback((skillType: SkillEffectType) => {
    clientRef.current?.send({ type: 'trigger_skill', skillType });
  }, []);

  const myRoomPlayer = room?.players.find((p) => p.id === myPlayerId) ?? room?.players[0];

  const renderActiveView = () => {
    if (!room || !myRoomPlayer) {
      return (
        <div className="home-layout">
          {/* 若透過掃描 QR Code 開啟且關閉了引導彈窗，頂部保留一鍵重新報到橫幅 */}
          {qrInviteBannerCode && (
            <section className="party-card qr-welcome-banner">
              <div>
                <strong>📱 準備加入房間 {qrInviteBannerCode}</strong>
                <span>挑好聖經人物、寫上名字，馬上和大家一起玩！</span>
              </div>
              <button
                type="button"
                className="party-btn btn-green"
                onClick={() => openJoinRoomWizard(undefined, qrInviteBannerCode)}
              >
                選角加入 {qrInviteBannerCode}
              </button>
            </section>
          )}

          {/* 聖經人物介紹櫥窗（純介紹瀏覽；實際選角與填名字於開桌時進行） */}
          <section
            className="party-card hero-roster-stage"
            style={{ backgroundColor: showcaseChar.bgColor }}
          >
            <div className="hero-stage-top">
              <div className="hero-tags">
                <span className="mini-chip chip-green">老少咸宜</span>
                <span className="mini-chip chip-teal">手機掃碼免安裝</span>
                <span className="mini-chip chip-gold">精讀本 66 卷</span>
              </div>
              <h2>認識 10 位聖經人物，邊玩邊認識聖經！</h2>
            </div>

            <div className="hero-character-strip">
              <div className="showcase-nav-avatar">
                <button
                  type="button"
                  className="showcase-arrow-btn"
                  aria-label="上一位聖經人物"
                  onClick={() => {
                    partyAudio.playTap();
                    setShowcaseIdx((i) => (i - 1 + CHARACTERS.length) % CHARACTERS.length);
                  }}
                >
                  <ChevronLeft size={18} />
                </button>
                <CharacterAvatar characterId={showcaseChar.id} size={82} />
                <button
                  type="button"
                  className="showcase-arrow-btn"
                  aria-label="下一位聖經人物"
                  onClick={() => {
                    partyAudio.playTap();
                    setShowcaseIdx((i) => (i + 1) % CHARACTERS.length);
                  }}
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="hero-player-fields">
                <div className="hero-char-headline">
                  <span className="mini-chip chip-cream">人物介紹 {showcaseIdx + 1}/10</span>
                  <strong>
                    {showcaseChar.name}・{showcaseChar.title}
                  </strong>
                  <span
                    className="mini-chip"
                    style={{ backgroundColor: showcaseChar.color, color: '#FFF' }}
                  >
                    {showcaseChar.skill.name}
                  </span>
                </div>
                <p className="hero-skill-line">
                  ⚡ {showcaseChar.skill.shortDesc} ｜ 🎲 {showcaseChar.customDiceName}
                </p>
                <span className="showcase-note">
                  📖 {showcaseChar.chapterRef} ・ 點選下方遊戲開桌時，再選擇角色並寫上名字
                </span>
              </div>

              <button
                type="button"
                className="party-btn btn-amber hero-roster-cta"
                onClick={() => setShowRoster(true)}
              >
                <Sparkles size={16} /> 查看全部人物介紹
              </button>
            </div>

            {/* 10 位人物快速預覽列 */}
            <div className="showcase-thumb-row" role="tablist" aria-label="預覽 10 位聖經人物">
              {CHARACTERS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === showcaseIdx}
                  className={`showcase-mini-pill ${idx === showcaseIdx ? 'is-active' : ''}`}
                  onClick={() => {
                    partyAudio.playTap();
                    setShowcaseIdx(idx);
                  }}
                >
                  <CharacterAvatar characterId={c.id} size={26} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 核心主打：24 格聖光旅途大富翁 */}
          <section className="party-card board-featured-card">
            <div className="featured-left">
              <span className="mini-chip chip-coral">多人首選・大富翁桌遊</span>
              <h3>🎲 聖光旅途大富翁</h3>
              <p>
                擲出角色專屬骰子，走訪聖經經典地標、集星塵點亮聖光之星；每回合輪流玩不同小遊戲，最後還有加碼翻盤獎！
              </p>

              <div className="round-pills" role="group" aria-label="桌遊回合數">
                {BOARD_ROUND_OPTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`swap-chip ${boardRounds === r ? 'is-selected' : ''}`}
                    onClick={() => setBoardRounds(r)}
                  >
                    ⏱️ {r} 回合（約 {r === 3 ? '3' : '5'} 分鐘）
                  </button>
                ))}
              </div>

              <div className="round-pills home-format-pills" role="group" aria-label="個人賽或團隊分組賽制">
                {MATCH_FORMAT_OPTIONS.map((fmt) => {
                  const meta = MATCH_FORMAT_META[fmt];
                  return (
                    <button
                      key={fmt}
                      type="button"
                      className={`swap-chip ${homeMatchFormat === fmt ? 'is-selected' : ''}`}
                      onClick={() => {
                        partyAudio.playTap();
                        setHomeMatchFormat(fmt);
                      }}
                    >
                      {fmt === 'ffa' ? '🏁 個人賽' : `🚩 ${meta.shortLabel} 團隊`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="featured-actions">
              <button
                type="button"
                className="party-btn btn-green btn-lg"
                onClick={() => openSoloWizard('board')}
              >
                <Dices size={20} /> 單人配電腦開玩
              </button>
              <button
                type="button"
                className="party-btn btn-teal btn-lg"
                onClick={() => openCreateRoomWizard('board')}
              >
                <QrCode size={20} /> 開多人房邀好友
              </button>
            </div>
          </section>

          {/* 大廳主聊天室 ＋ 即時各房間遊戲狀態看板（等待中／進行中／結束可立即選角加入） */}
          <MainLobbyHub
            hub={hub}
            hubStatus={hubStatus}
            defaultSenderName={profile.name}
            joinCodeInput={joinCodeInput}
            onJoinCodeInputChange={setJoinCodeInput}
            onJoinCodeSubmit={openJoinRoomWizard}
            onJoinRoomFromDirectory={(code, isFinishedRound) => {
              partyAudio.unlock();
              partyAudio.playTap();
              setSetupIntent({
                action: 'join',
                roomCode: code,
                headingLabel: isFinishedRound
                  ? `加入剛結束的房間 ${code}（準備下一局）`
                  : `加入考查班房間 ${code}`,
              });
            }}
            onSendHubChat={handleSendHubChat}
          />

          {/* 每日高分排行榜 Top 10（每日 00:00 自動重置，單人與多人完賽皆自動計分） */}
          <DailyLeaderboardCard
            entries={hub.leaderboard}
            dateKey={hub.dateKey}
            myPlayerName={profile.name}
          />

          {/* 精選聖經小遊戲書架 */}
          <section className="shelf-section" aria-label="精選聖經小遊戲">
            <div className="shelf-head">
              <div>
                <h3>🎮 精選聖經小遊戲（共 {MINI_GAME_REGISTRY.length} 款）</h3>
                <p>可單人練習，也能開房揪最多 8 人一起玩，換遊戲免重新掃碼。</p>
              </div>
              <div className="shelf-filter-row" role="tablist" aria-label="小遊戲分類篩選">
                {(
                  [
                    { id: 'all', label: `全部 ${MINI_GAME_REGISTRY.length} 款` },
                    { id: 'memory', label: '🧠 益智配對' },
                    { id: 'action', label: '⚡ 反應競速' },
                    { id: 'coop', label: '🤝 同心協力' },
                    { id: 'bible', label: '📖 經卷地理' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={shelfFilter === tab.id}
                    className={`swap-chip ${shelfFilter === tab.id ? 'is-selected' : ''}`}
                    onClick={() => {
                      partyAudio.playTap();
                      setShelfFilter(tab.id);
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="minigames-grid">
              {MINI_GAME_REGISTRY.filter(
                (g) => shelfFilter === 'all' || g.category === shelfFilter,
              ).map((g) => (
                <article key={g.id} className="party-card minigame-shelf-card">
                  <div className="mg-card-top">
                    <span className="mg-icon" style={{ backgroundColor: `${g.accentColor}22` }}>
                      {g.icon}
                    </span>
                    <div className="mg-badges">
                      <span className="mini-chip chip-cream">{g.badge}</span>
                      <span className="mini-chip chip-cream">
                        <Clock size={12} /> {g.durationSec} 秒
                      </span>
                    </div>
                  </div>
                  <h4>{g.title}</h4>
                  <p>{g.subtitle}</p>
                  <span className="mg-bible-focus">📖 {g.bibleFocus}</span>
                  <div className="mg-card-btns">
                    <button
                      type="button"
                      className="party-btn btn-green btn-sm"
                      onClick={() => openSoloWizard('freeplay', g.id)}
                    >
                      單人練習
                    </button>
                    <button
                      type="button"
                      className="party-btn btn-cream btn-sm"
                      onClick={() => openCreateRoomWizard('freeplay', g.id)}
                    >
                      <Users size={15} /> 開多人房
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* 預告擴充條（有待推新玩法時以小字呈現） */}
            {UPCOMING_MINI_GAMES.length > 0 && (
              <div className="upcoming-strip">
                <strong>✨ 更多規劃中玩法（搶先看）：</strong>
                <div className="upcoming-chips">
                  {UPCOMING_MINI_GAMES.map((u) => (
                    <span key={u.id} className="upcoming-pill" title={u.tagline}>
                      <span className="upcoming-pill-title">
                        {u.icon} {u.title}
                      </span>
                      <span className="upcoming-pill-sub">{u.tagline}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 精讀本聖經資料來源、問題回報與低調署名 */}
          <footer className="platform-footer">
            <span>
              人物特色與 66 卷資料參考{' '}
              <a href={STUDY_BIBLE_INDEX_URL} target="_blank" rel="noreferrer">
                JW.ORG 多媒體圖書館・影片 <ExternalLink size={12} />
              </a>
              ・適合考查班、親友與家庭同樂
            </span>
            <div className="footer-sub-row">
              <button
                type="button"
                className="footer-bug-link"
                onClick={() => setShowBugReport(true)}
              >
                <Bug size={13} /> 發現 Bug 或有建議？點此回報
              </button>
              <span className="subtle-credit" aria-label="作者署名">
                Vibe coded by 小凱 (2026)
              </span>
            </div>
          </footer>
        </div>
      );
    }

    // 房間大廳
    if (room.phase === 'lobby') {
      return (
        <LobbyRoom
          room={room}
          myPlayerId={myPlayerId}
          connStatus={connStatus}
          onConfigureRoom={(cfg) => clientRef.current?.send({ type: 'configure_room', ...cfg })}
          onSwitchTeam={(team, targetPlayerId) =>
            clientRef.current?.send({ type: 'switch_team', team, targetPlayerId })
          }
          onBalanceTeams={() => clientRef.current?.send({ type: 'balance_teams' })}
          onFillBots={(targetCount) =>
            clientRef.current?.send({ type: 'fill_bots', targetCount })
          }
          onRemoveBots={() => clientRef.current?.send({ type: 'remove_bots' })}
          onStartParty={() => clientRef.current?.send({ type: 'start_party' })}
          onSendChat={handleSendChat}
          onOpenRoster={() => setShowRoster(true)}
          onLeave={handleLeaveToHome}
        />
      );
    }

    // 桌遊棋盤（擲骰或準備進入小遊戲）
    if (room.phase === 'board_turn' || room.phase === 'minigame_intro') {
      return (
        <PartyBoardView
          room={room}
          myPlayerId={myPlayerId}
          onRollDice={(diceChoice) => clientRef.current?.send({ type: 'roll_dice', diceChoice })}
          onAnswerSurpriseQuiz={(optionIndex) =>
            clientRef.current?.send({ type: 'answer_surprise_quiz', optionIndex })
          }
          onLaunchMiniGame={(gameId) =>
            clientRef.current?.send({ type: 'launch_minigame', gameId })
          }
        />
      );
    }

    // 進行中的小遊戲
    if (room.phase === 'minigame_playing' && room.activeMiniGame) {
      const def = MINI_GAMES_BY_ID[room.activeMiniGame.gameId];
      const GameComponent = def.Component;
      const teamMode = isTeamFormat(room.matchFormat);
      const teamStanding = teamMode ? computeMiniGameTeamStanding(room.players) : null;
      const myTeam = resolvePlayerTeam(myRoomPlayer);
      const totalTeamPts = teamStanding
        ? teamStanding.blue.totalScore + teamStanding.gold.totalScore
        : 0;
      const blueRatio =
        teamStanding && totalTeamPts > 0
          ? Math.max(12, Math.min(88, Math.round((teamStanding.blue.totalScore / totalTeamPts) * 100)))
          : 50;

      return (
        <div className="active-minigame-shell">
          <div className="minigame-topbar">
            <div className="mg-top-title">
              <span>{def.icon}</span>
              <strong>{def.title}</strong>
              {teamMode && (
                <span className="mini-chip chip-gold">
                  🚩 {MATCH_FORMAT_META[room.matchFormat].shortLabel}
                </span>
              )}
            </div>
            <div className={`mg-timer-pill ${room.activeMiniGame.remainingSec <= 10 ? 'is-urgent' : ''}`}>
              <Clock size={16} /> {room.activeMiniGame.remainingSec} 秒
            </div>
          </div>

          {teamMode && teamStanding && (
            <div className="live-team-scorebar" aria-label="團隊即時總分對決">
              <div className={`lts-side lts-blue ${myTeam === 'blue' ? 'is-my-team' : ''}`}>
                <span>
                  {TEAM_META.blue.badge} {TEAM_META.blue.shortName}
                  {myTeam === 'blue' ? '（你）' : ''}
                </span>
                <strong>{teamStanding.blue.totalScore} 分</strong>
              </div>
              <div className="lts-bar-track" aria-hidden="true">
                <div className="lts-bar-blue" style={{ width: `${blueRatio}%` }} />
                <div className="lts-bar-gold" style={{ width: `${100 - blueRatio}%` }} />
              </div>
              <div className={`lts-side lts-gold ${myTeam === 'gold' ? 'is-my-team' : ''}`}>
                <strong>{teamStanding.gold.totalScore} 分</strong>
                <span>
                  {myTeam === 'gold' ? '（你）' : ''}
                  {TEAM_META.gold.shortName} {TEAM_META.gold.badge}
                </span>
              </div>
            </div>
          )}

          <Suspense
            fallback={
              <div className="party-card loading-game-card" role="status">
                <span>{def.icon}</span>
                <strong>正在載入《{def.title}》…</strong>
              </div>
            }
          >
            <GameComponent
              key={`${room.activeMiniGame.gameId}-${room.activeMiniGame.seed}`}
              seed={room.activeMiniGame.seed}
              durationSec={room.activeMiniGame.durationSec}
              remainingSec={room.activeMiniGame.remainingSec}
              myPlayer={myRoomPlayer}
              players={room.players}
              incomingDisruption={incomingDisruption}
              onDismissDisruption={() => setIncomingDisruption(null)}
              onProgress={handleMiniGameProgress}
              onTriggerSkill={handleTriggerSkill}
            />
          </Suspense>
        </div>
      );
    }

    // 小遊戲結算或終局頒獎典禮
    return (
      <MatchSummaryModal
        room={room}
        myPlayerId={myPlayerId}
        onContinueBoard={() => clientRef.current?.send({ type: 'continue_after_minigame' })}
        onPlayNextFreeGame={(nextGameId) =>
          clientRef.current?.send({ type: 'continue_after_minigame', nextGameId })
        }
        onReturnLobby={() => clientRef.current?.send({ type: 'return_to_lobby' })}
        onExitHome={handleLeaveToHome}
      />
    );
  };

  return (
    <div className="app-shell">
      {errorToast && (
        <div className="error-toast" role="alert">
          {errorToast}
        </div>
      )}

      {/* 頂部常駐導覽列 */}
      <header className="global-topbar">
        <div className="brand-block">
          {room ? (
            <button
              type="button"
              className="icon-btn"
              onClick={handleLeaveToHome}
              aria-label="回到首頁"
              title="回到首頁"
            >
              <Home size={18} />
            </button>
          ) : (
            <span className="brand-emblem" aria-hidden="true">
              🌟
            </span>
          )}
          <div>
            <h1>聖經考查趣</h1>
            {room && (
              <span className="brand-sub">
                房間 {room.code} ・{' '}
                {isTeamFormat(room.matchFormat)
                  ? `🚩 ${MATCH_FORMAT_META[room.matchFormat].shortLabel} 團隊賽`
                  : `${room.players.length} 人同樂`}
              </span>
            )}
          </div>
        </div>

        <div className="topbar-actions">
          {room && room.phase !== 'lobby' && (
            <button
              type="button"
              className="party-btn btn-amber btn-sm topbar-chat-btn"
              onClick={() => setShowRoomChat(true)}
            >
              <MessageCircle size={16} /> 聊天
              {unreadChatCount > 0 && (
                <span className="chat-unread-badge">{unreadChatCount}</span>
              )}
            </button>
          )}
          <button
            type="button"
            className="party-btn btn-cream btn-sm"
            onClick={() => setShowCodex(true)}
          >
            <BookOpen size={16} /> 精讀本圖鑑
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="回報問題"
            title="回報 Bug 或建議"
            onClick={() => setShowBugReport(true)}
          >
            <Bug size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={profile.soundMuted ? '開啟音效' : '靜音'}
            onClick={() => setProfile((p) => ({ ...p, soundMuted: !p.soundMuted }))}
          >
            {profile.soundMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </header>

      <main className="app-main">{renderActiveView()}</main>

      {setupIntent && (
        <MultiplayerSetupModal
          intent={setupIntent}
          initialCharacterId={profile.characterId}
          initialNickname={profile.name}
          onConfirm={handleConfirmMultiplayerSetup}
          onClose={() => setSetupIntent(null)}
        />
      )}

      {showRoster && (
        <CharacterRosterModal
          currentId={room ? profile.characterId : showcaseChar.id}
          browseOnly={!room}
          onSelect={handleSelectCharacter}
          onClose={() => setShowRoster(false)}
        />
      )}

      {showCodex && (
        <BibleCodexModal
          exploredBookIds={profile.exploredBookIds}
          onClose={() => setShowCodex(false)}
        />
      )}

      {showRoomChat && room && (
        <RoomChatPanel
          messages={room.chat}
          myPlayerId={myPlayerId}
          roomCode={room.code}
          variant="modal"
          onSend={handleSendChat}
          onClose={() => setShowRoomChat(false)}
        />
      )}

      {showBugReport && (
        <BugReportModal
          currentContext={
            !room
              ? '首頁'
              : room.phase === 'lobby'
                ? '多人房間大廳'
                : room.phase === 'board_turn' || room.phase === 'minigame_intro'
                  ? `聖光旅途大富翁（第 ${room.board.currentRound}/${room.board.maxRounds} 回合）`
                  : room.phase === 'minigame_playing' && room.activeMiniGame
                    ? `小遊戲：${MINI_GAMES_BY_ID[room.activeMiniGame.gameId].title}`
                    : '遊戲結算畫面'
          }
          onClose={() => setShowBugReport(false)}
        />
      )}
    </div>
  );
}

export default App;
