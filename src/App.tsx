import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  Dices,
  ExternalLink,
  Home,
  QrCode,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BOARD_ROUND_OPTIONS,
  BoardRoundCount,
  MiniGameId,
  PartyMode,
  RoomSnapshot,
  ServerMessage,
} from '../shared/protocol';
import { PartyBoardView } from './board/PartyBoardView';
import { BibleCodexModal } from './components/BibleCodexModal';
import { CharacterAvatar } from './components/CharacterAvatar';
import { CharacterRosterModal } from './components/CharacterRosterModal';
import { LobbyRoom } from './components/LobbyRoom';
import { MatchSummaryModal } from './components/MatchSummaryModal';
import {
  MultiplayerSetupIntent,
  MultiplayerSetupModal,
} from './components/MultiplayerSetupModal';
import { STUDY_BIBLE_INDEX_URL } from './data/bibleBooks';
import { CHARACTERS_BY_ID, CharacterId, SkillEffectType } from './data/characters';
import {
  MINI_GAME_REGISTRY,
  MINI_GAMES_BY_ID,
  UPCOMING_MINI_GAMES,
} from './minigames/registry';
import type { ActiveDisruption, MiniGameProgressPayload } from './minigames/types';
import { ConnectionStatus, PartyTransportClient } from './network/multiplayerClient';
import { partyAudio } from './utils/audio';
import { LocalPlayerProfile, loadLocalProfile, saveLocalProfile } from './utils/storage';

export function App() {
  const [profile, setProfile] = useState<LocalPlayerProfile>(() => loadLocalProfile());
  const [boardRounds, setBoardRounds] = useState<BoardRoundCount>(3);
  const [joinCodeInput, setJoinCodeInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 6);
  });
  const [qrInviteBannerCode, setQrInviteBannerCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 6);
  });

  const [connStatus, setConnStatus] = useState<ConnectionStatus>('disconnected');
  const [myPlayerId, setMyPlayerId] = useState('');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [incomingDisruption, setIncomingDisruption] = useState<ActiveDisruption | null>(null);

  const [showRoster, setShowRoster] = useState(false);
  const [showCodex, setShowCodex] = useState(false);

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
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const myChar = CHARACTERS_BY_ID[profile.characterId];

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

  const handleStartSolo = (mode: PartyMode, gameId: MiniGameId = 'trait-link-match') => {
    partyAudio.unlock();
    partyAudio.playStarFanfare();
    const client = ensureClient();
    client.startLocalSolo(
      {
        type: 'create_room',
        mode,
        selectedGameId: gameId,
        maxRounds: boardRounds,
        player: {
          name: profile.name,
          characterId: profile.characterId,
        },
      },
      true,
    );
    setProfile((p) => ({ ...p, gamesPlayed: p.gamesPlayed + 1 }));
  };

  /** 進入多人開房前，一律先請玩家「挑選聖經人物 → 自行輸入暱稱」 */
  const openCreateRoomWizard = (mode: PartyMode, gameId: MiniGameId = 'trait-link-match') => {
    partyAudio.unlock();
    partyAudio.playTap();
    const gameName = MINI_GAMES_BY_ID[gameId]?.shortTitle ?? '聖經小遊戲';
    setSetupIntent({
      action: 'create',
      mode,
      gameId,
      headingLabel:
        mode === 'board'
          ? `建立多人考查班桌遊（${boardRounds} 回合）`
          : `建立多人考查班：${gameName}`,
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
      unlockedCharacterIds: prev.unlockedCharacterIds.includes(characterId)
        ? prev.unlockedCharacterIds
        : [...prev.unlockedCharacterIds, characterId],
    }));

    const client = ensureClient();
    client.useMultiplayerTransport();
    client.connect();

    if (currentIntent.action === 'create') {
      client.send({
        type: 'create_room',
        mode: currentIntent.mode ?? 'board',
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
                <strong>📱 已掃描考查班房間代碼：{qrInviteBannerCode}</strong>
                <span>點擊下方按鈕先選好你的聖經人物並輸入暱稱，就能立即加入！</span>
              </div>
              <button
                type="button"
                className="party-btn btn-green"
                onClick={() => openJoinRoomWizard(undefined, qrInviteBannerCode)}
              >
                挑選角色並加入 {qrInviteBannerCode}
              </button>
            </section>
          )}

          {/* 瑪利歐賽車風：主角角色立牌區 */}
          <section className="party-card hero-roster-stage" style={{ backgroundColor: myChar.bgColor }}>
            <div className="hero-stage-top">
              <div className="hero-tags">
                <span className="mini-chip chip-green">零血腥・全年齡</span>
                <span className="mini-chip chip-teal">iOS ＆ Android 掃碼即玩</span>
                <span className="mini-chip chip-gold">精讀本聖經 66 卷互動</span>
              </div>
              <h2>選好聖經人物，一起玩考查班小遊戲！</h2>
            </div>

            <div className="hero-character-strip">
              <button
                type="button"
                className="hero-avatar-btn"
                onClick={() => setShowRoster(true)}
                aria-label="開啟 10 位聖經人物選角面板"
              >
                <CharacterAvatar characterId={myChar.id} size={86} />
                <span className="swap-pill">換角</span>
              </button>

              <div className="hero-player-fields">
                <div className="hero-char-headline">
                  <strong>
                    {myChar.name}・{myChar.title}
                  </strong>
                  <span className="mini-chip" style={{ backgroundColor: myChar.color, color: '#FFF' }}>
                    {myChar.skill.name}
                  </span>
                </div>
                <p className="hero-skill-line">
                  ⚡ {myChar.skill.shortDesc} ｜ 🎲 特色骰：{myChar.customDiceName}
                </p>

                <div className="hero-input-row">
                  <input
                    type="text"
                    className="name-input"
                    value={profile.name}
                    maxLength={14}
                    aria-label="玩家暱稱"
                    placeholder="輸入你的考查班暱稱"
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  />
                  <button
                    type="button"
                    className="party-btn btn-amber btn-sm"
                    onClick={() => setShowRoster(true)}
                  >
                    <Sparkles size={16} /> 選擇 10 位聖經角色
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 核心主打：24 格聖光旅途考查班桌遊 */}
          <section className="party-card board-featured-card">
            <div className="featured-left">
              <span className="mini-chip chip-coral">招牌桌遊模式・Super Mario Party 玩法</span>
              <h3>🎲 聖光旅途 24 格大富翁桌遊</h3>
              <p>
                擲出你的聖經角色專屬特色骰子！走遍紅海、伯利恆與加利利湖收集星塵點亮聖光之星，每回合全員自動開打不同聖經小遊戲，終局更有 Bonus Stars 逆轉大獎！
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
            </div>

            <div className="featured-actions">
              <button
                type="button"
                className="party-btn btn-green btn-lg"
                onClick={() => handleStartSolo('board')}
              >
                <Dices size={20} /> 單人＋AI 立刻開桌
              </button>
              <button
                type="button"
                className="party-btn btn-teal btn-lg"
                onClick={() => openCreateRoomWizard('board')}
              >
                <QrCode size={20} /> 開多人房（掃 QR Code）
              </button>
            </div>
          </section>

          {/* 自由選玩書架：首發 5 款可擴充聖經小遊戲 */}
          <section className="shelf-section" aria-label="自由選玩小遊戲書架">
            <div className="shelf-head">
              <div>
                <h3>🎮 自由選玩小遊戲書架（首發 5 款・持續擴充）</h3>
                <p>單人隨時練手感，或開房跟最多 8 位考查班夥伴免拆房輪流玩透透！</p>
              </div>
            </div>

            <div className="minigames-grid">
              {MINI_GAME_REGISTRY.map((g) => (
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
                      onClick={() => handleStartSolo('freeplay', g.id)}
                    >
                      單人速玩
                    </button>
                    <button
                      type="button"
                      className="party-btn btn-cream btn-sm"
                      onClick={() => openCreateRoomWizard('freeplay', g.id)}
                    >
                      <Users size={15} /> 多人開房
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* 預告擴充條 */}
            <div className="upcoming-strip">
              <strong>✨ 未來擴充小遊戲插槽已就緒：</strong>
              <div className="upcoming-chips">
                {UPCOMING_MINI_GAMES.map((u) => (
                  <span key={u.id} className="upcoming-pill" title={u.tagline}>
                    {u.icon} {u.title}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 快速輸入 4 碼加入考查班房間 */}
          <section className="party-card join-bar-card">
            <form className="join-form" onSubmit={openJoinRoomWizard}>
              <div className="join-info">
                <strong>🔗 輸入代碼加入考查班房間</strong>
                <span>
                  iOS／Android 跨平台同步（
                  {connStatus === 'connected'
                    ? '連線就緒'
                    : connStatus === 'connecting'
                      ? '連線中…'
                      : import.meta.env.DEV
                        ? '本機區網待命'
                        : 'WebRTC P2P 待命'}
                  ）
                </span>
              </div>
              <div className="join-controls">
                <input
                  type="text"
                  className="code-input"
                  value={joinCodeInput}
                  maxLength={6}
                  placeholder="4 碼房號"
                  aria-label="4 碼房間代碼"
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                />
                <button type="submit" className="party-btn btn-amber">
                  加入房間
                </button>
              </div>
            </form>
          </section>

          {/* 精讀本聖經資料來源與低調署名 */}
          <footer className="platform-footer">
            <span>
              本平台人物特質與 66 卷分類參考{' '}
              <a href={STUDY_BIBLE_INDEX_URL} target="_blank" rel="noreferrer">
                JW.ORG《精讀本聖經》聖經卷目 <ExternalLink size={12} />
              </a>
              ・全程零暴力零血腥，適合考查班與家庭同樂
            </span>
            <span className="subtle-credit" aria-label="作者署名">
              Vibe coded by 小凱 (2026)
            </span>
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
          onFillBots={() => clientRef.current?.send({ type: 'fill_bots', targetCount: 4 })}
          onRemoveBots={() => clientRef.current?.send({ type: 'remove_bots' })}
          onStartParty={() => clientRef.current?.send({ type: 'start_party' })}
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
      return (
        <div className="active-minigame-shell">
          <div className="minigame-topbar">
            <div className="mg-top-title">
              <span>{def.icon}</span>
              <strong>{def.title}</strong>
            </div>
            <div className={`mg-timer-pill ${room.activeMiniGame.remainingSec <= 10 ? 'is-urgent' : ''}`}>
              <Clock size={16} /> {room.activeMiniGame.remainingSec} 秒
            </div>
          </div>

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
                房間 {room.code} ・ {room.players.length} 人同樂
              </span>
            )}
          </div>
        </div>

        <div className="topbar-actions">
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
          currentId={profile.characterId}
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
    </div>
  );
}

export default App;
