import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bot,
  Check,
  Copy,
  Flag,
  Play,
  QrCode,
  Scale,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  BOARD_ROUND_OPTIONS,
  BoardRoundCount,
  MATCH_FORMAT_OPTIONS,
  MatchFormat,
  MiniGameId,
  PartyMode,
  RoomSnapshot,
  TeamId,
} from '../../shared/protocol';
import {
  MATCH_FORMAT_META,
  TEAM_META,
  getTeamTargetPerSide,
  getTeamTargetTotal,
  isTeamFormat,
  resolvePlayerTeam,
} from '../../shared/teamUtils';
import { CHARACTERS_BY_ID } from '../data/characters';
import { MINI_GAME_REGISTRY } from '../minigames/registry';
import type { ConnectionStatus } from '../network/multiplayerClient';
import { partyAudio } from '../utils/audio';
import { CharacterAvatar } from './CharacterAvatar';
import { RoomChatPanel } from './RoomChatPanel';

interface LobbyRoomProps {
  room: RoomSnapshot;
  myPlayerId: string;
  connStatus: ConnectionStatus;
  onConfigureRoom: (cfg: {
    mode?: PartyMode;
    matchFormat?: MatchFormat;
    selectedGameId?: MiniGameId;
    maxRounds?: BoardRoundCount;
  }) => void;
  onSwitchTeam: (team: TeamId, targetPlayerId?: string) => void;
  onBalanceTeams: () => void;
  onFillBots: (targetCount?: number) => void;
  onRemoveBots: () => void;
  onStartParty: () => void;
  onSendChat: (text: string) => void;
  onOpenRoster: () => void;
  onLeave: () => void;
}

export const LobbyRoom: React.FC<LobbyRoomProps> = ({
  room,
  myPlayerId,
  connStatus,
  onConfigureRoom,
  onSwitchTeam,
  onBalanceTeams,
  onFillBots,
  onRemoveBots,
  onStartParty,
  onSendChat,
  onOpenRoster,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [joinUrl, setJoinUrl] = useState('');

  const isHost = room.hostId === myPlayerId;
  const hasBots = room.players.some((p) => p.isBot);
  const me = room.players.find((p) => p.id === myPlayerId);
  const teamMode = isTeamFormat(room.matchFormat);
  const perTeamCap = getTeamTargetPerSide(room.matchFormat);
  const targetTotal = teamMode ? getTeamTargetTotal(room.matchFormat) : 4;
  const humanCount = room.players.filter((p) => !p.isBot).length;

  const bluePlayers = room.players.filter((p, i) => resolvePlayerTeam(p, i) === 'blue');
  const goldPlayers = room.players.filter((p, i) => resolvePlayerTeam(p, i) === 'gold');
  const myTeam: TeamId = me ? resolvePlayerTeam(me) : 'blue';

  useEffect(() => {
    let active = true;
    async function generateJoinQr() {
      let host = window.location.host;
      const proto = window.location.protocol;
      const cleanedPath = window.location.pathname.replace(/\/index\.html$/i, '');
      const basePath = cleanedPath.endsWith('/') ? cleanedPath : `${cleanedPath}/`;

      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        try {
          const res = await fetch('/api/network');
          if (res.ok) {
            const info = (await res.json()) as { ips?: string[] };
            if (info.ips && info.ips.length > 0) {
              const port = window.location.port ? `:${window.location.port}` : '';
              host = `${info.ips[0]}${port}`;
            }
          }
        } catch {
          // ignore
        }
      }

      const url = `${proto}//${host}${basePath}?room=${room.code}`;
      if (!active) return;
      setJoinUrl(url);
      try {
        const dataUrl = await QRCode.toDataURL(url, {
          width: 220,
          margin: 2,
          color: { dark: '#16324F', light: '#FFFDF7' },
        });
        if (active) setQrDataUrl(dataUrl);
      } catch {
        // ignore
      }
    }
    void generateJoinQr();
    return () => {
      active = false;
    };
  }, [room.code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl || room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="lobby-shell">
      <div className="lobby-topbar">
        <button type="button" className="party-btn btn-cream btn-sm" onClick={onLeave}>
          <ArrowLeft size={16} /> 離開房間
        </button>
        <span className="hud-pill pill-teal">
          <Users size={15} /> 多人考查班房（{room.players.length}/8 人）
        </span>
      </div>

      {/* QR Code 與 4 碼房號卡片 */}
      <section className="party-card room-code-card">
        <div className="room-code-head">
          <div>
            <span className="room-code-label">
              {connStatus === 'connected'
                ? '🟢 房間已就緒・親友可直接掃碼加入'
                : connStatus === 'connecting'
                  ? '🟡 房間準備中（約 1～2 秒）…'
                  : '🔴 連線暫時不穩（可先加電腦夥伴，或檢查網路）'}
            </span>
            <div className="room-code-value">{room.code}</div>
          </div>
          <div className="room-code-btns">
            <button type="button" className="party-btn btn-amber btn-sm" onClick={handleCopy}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? '已複製連結' : '複製邀請'}
            </button>
            <button
              type="button"
              className="party-btn btn-cream btn-sm"
              onClick={() => setShowQr((s) => !s)}
            >
              <QrCode size={16} /> {showQr ? '收合 QR' : '顯示 QR'}
            </button>
          </div>
        </div>

        {showQr && (
          <div className="qr-inline-box">
            {qrDataUrl && <img src={qrDataUrl} alt="掃描 QR Code 加入房間" className="qr-img" />}
            <div className="qr-copy">
              <h4>📱 手機相機一掃就能進房！</h4>
              <p>免下載 App，支援 iOS 與 Android 直接一起玩。</p>
              <code className="join-url-code">{joinUrl}</code>
            </div>
          </div>
        )}
      </section>

      {/* 玩法模式設定（房主可隨時切換，不拆房！） */}
      <section className="party-card lobby-mode-card">
        <div className="mode-toggle-row">
          <button
            type="button"
            disabled={!isHost}
            className={`mode-tab ${room.mode === 'board' ? 'is-active' : ''}`}
            onClick={() => onConfigureRoom({ mode: 'board' })}
          >
            🎲 聖光旅途考查班桌遊
          </button>
          <button
            type="button"
            disabled={!isHost}
            className={`mode-tab ${room.mode === 'freeplay' ? 'is-active' : ''}`}
            onClick={() => onConfigureRoom({ mode: 'freeplay' })}
          >
            🎮 自由選玩單款小遊戲
          </button>
        </div>

        {/* 賽制切換：個人賽 / 2v2 / 3v3 / 4v4 */}
        <div className="lobby-format-box">
          <div className="lobby-format-head">
            <span className="lobby-format-label">
              <Flag size={15} /> 對戰賽制：
            </span>
            <div className="round-pills" role="group" aria-label="對戰賽制選擇">
              {MATCH_FORMAT_OPTIONS.map((fmt) => {
                const meta = MATCH_FORMAT_META[fmt];
                const disabledByHumans =
                  isTeamFormat(fmt) && humanCount > meta.totalPlayers;
                return (
                  <button
                    key={fmt}
                    type="button"
                    disabled={!isHost || disabledByHumans}
                    className={`swap-chip ${room.matchFormat === fmt ? 'is-selected' : ''}`}
                    title={
                      disabledByHumans
                        ? `目前已有 ${humanCount} 位真人，請選擇較大編制`
                        : meta.description
                    }
                    onClick={() => {
                      partyAudio.playTap();
                      onConfigureRoom({ matchFormat: fmt });
                    }}
                  >
                    {fmt === 'ffa' ? '🏁 個人賽' : `🚩 ${meta.shortLabel}（${meta.totalPlayers} 人）`}
                  </button>
                );
              })}
            </div>
          </div>
          {teamMode && (
            <p className="lobby-format-hint">
              ✨ 藍隊 vs 金隊同心加總積分！護盾庇護隊友、干擾僅鎖定敵隊；人數不足開局時自動補電腦隊友。
            </p>
          )}
        </div>

        {room.mode === 'board' ? (
          <div className="lobby-sub-options">
            <span>桌遊回合數（每回合輪流玩不同小遊戲）：</span>
            <div className="round-pills">
              {BOARD_ROUND_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={!isHost}
                  className={`swap-chip ${room.board.maxRounds === r ? 'is-selected' : ''}`}
                  onClick={() => onConfigureRoom({ maxRounds: r })}
                >
                  {r} 回合（約 {r === 3 ? '3' : '5'} 分鐘）
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="lobby-game-picker">
            {MINI_GAME_REGISTRY.map((g) => (
              <button
                key={g.id}
                type="button"
                disabled={!isHost}
                className={`lobby-game-tile ${room.selectedGameId === g.id ? 'is-selected' : ''}`}
                onClick={() => onConfigureRoom({ selectedGameId: g.id })}
              >
                <span className="lgt-icon">{g.icon}</span>
                <strong>{g.title}</strong>
                <small>{g.durationSec} 秒</small>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 房間成員與所選聖經角色（團隊模式自動切換為藍隊 vs 金隊雙欄分隊面板） */}
      <section className="party-card">
        <div className="roster-section-head">
          <h3>
            {teamMode
              ? `🚩 ${MATCH_FORMAT_META[room.matchFormat].label} 分隊名單（${room.players.length}/${targetTotal}）`
              : `房間裡的夥伴（${room.players.length}/8）`}
          </h3>
          <div className="roster-head-actions">
            {teamMode && isHost && (
              <button
                type="button"
                className="party-btn btn-cream btn-sm"
                onClick={() => {
                  partyAudio.playTap();
                  onBalanceTeams();
                }}
              >
                <Scale size={15} /> 平均分隊
              </button>
            )}
            <button type="button" className="party-btn btn-cream btn-sm" onClick={onOpenRoster}>
              <Sparkles size={15} /> 換人物（{me ? CHARACTERS_BY_ID[me.characterId].name : '摩西'}）
            </button>
          </div>
        </div>

        {teamMode ? (
          <div className="lobby-teams-grid">
            {(['blue', 'gold'] as const).map((teamId) => {
              const meta = TEAM_META[teamId];
              const list = teamId === 'blue' ? bluePlayers : goldPlayers;
              const otherTeam: TeamId = teamId === 'blue' ? 'gold' : 'blue';
              const emptySlots = Math.max(0, perTeamCap - list.length);
              const humanOnDest = list.filter((p) => !p.isBot).length;
              const canJoinThisTeam = myTeam !== teamId && humanOnDest < perTeamCap;

              return (
                <div key={teamId} className={`lobby-team-col team-col-${teamId}`}>
                  <div className="lobby-team-head">
                    <div className="lobby-team-title">
                      <span>{meta.badge}</span>
                      <strong>{meta.name}</strong>
                      <span className="lobby-team-count">
                        {list.length} / {perTeamCap}
                      </span>
                    </div>
                    {canJoinThisTeam && (
                      <button
                        type="button"
                        className="party-btn btn-cream btn-sm team-join-btn"
                        onClick={() => {
                          partyAudio.playTap();
                          onSwitchTeam(teamId);
                        }}
                      >
                        加入{meta.shortName}
                      </button>
                    )}
                  </div>

                  <div className="lobby-team-members">
                    {list.map((p) => {
                      const char = CHARACTERS_BY_ID[p.characterId];
                      const canMove = isHost || p.id === myPlayerId;
                      return (
                        <div
                          key={p.id}
                          className={`lobby-team-member ${p.id === myPlayerId ? 'is-me' : ''}`}
                        >
                          <CharacterAvatar characterId={p.characterId} size={42} />
                          <div className="ltm-info">
                            <strong>
                              {p.name} {p.isHost ? '👑' : ''}
                            </strong>
                            <span>
                              {char.name}・{p.isBot ? '🤖 電腦隊友' : '📱 真人'}
                            </span>
                          </div>
                          {canMove && (
                            <button
                              type="button"
                              className="team-swap-mini-btn"
                              title={`調至${TEAM_META[otherTeam].name}`}
                              onClick={() => {
                                partyAudio.playTap();
                                onSwitchTeam(otherTeam, p.id);
                              }}
                            >
                              <ArrowLeftRight size={13} /> 換隊
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {Array.from({ length: emptySlots }).map((_, idx) => (
                      <div key={`empty-${teamId}-${idx}`} className="lobby-team-slot-empty">
                        等待隊友加入（開局自動補電腦）
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="lobby-roster-grid">
            {room.players.map((p) => {
              const char = CHARACTERS_BY_ID[p.characterId];
              return (
                <div
                  key={p.id}
                  className={`lobby-player-tile ${p.id === myPlayerId ? 'is-me' : ''}`}
                  style={{ backgroundColor: char.bgColor }}
                >
                  <CharacterAvatar characterId={p.characterId} size={52} />
                  <strong>
                    {p.name} {p.isHost ? '👑' : ''}
                  </strong>
                  <span className="lpt-char">
                    {char.name}・{char.skill.name}
                  </span>
                  <span className="lpt-tag">{p.isBot ? '🤖 電腦夥伴' : '📱 真人'}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 房間即時聊天室（開房等待時大家就能先打招呼聊天） */}
      <RoomChatPanel
        messages={room.chat}
        myPlayerId={myPlayerId}
        roomCode={room.code}
        variant="inline"
        onSend={onSendChat}
      />

      {/* 房主啟動列 */}
      <div className="lobby-footer-bar">
        {isHost ? (
          <>
            <div className="bot-btn-group">
              {room.players.length < targetTotal && (
                <button
                  type="button"
                  className="party-btn btn-cream"
                  onClick={() => onFillBots(targetTotal)}
                >
                  <Bot size={18} />{' '}
                  {teamMode ? `補滿 ${targetTotal} 人電腦隊友` : '加入電腦夥伴'}
                </button>
              )}
              {hasBots && (
                <button type="button" className="party-btn btn-cream" onClick={onRemoveBots}>
                  移除電腦
                </button>
              )}
            </div>
            <button
              type="button"
              className="party-btn btn-green btn-lg"
              onClick={() => {
                partyAudio.unlock();
                partyAudio.playStarFanfare();
                onStartParty();
              }}
            >
              <Play size={22} />{' '}
              {teamMode
                ? `開始 ${MATCH_FORMAT_META[room.matchFormat].shortLabel} 團隊賽！`
                : room.mode === 'board'
                  ? '開始桌遊！'
                  : '開始遊戲！'}
            </button>
          </>
        ) : (
          <div className="waiting-pill">⏳ 等待房主按下「開始」即可同步開玩！</div>
        )}
      </div>
    </div>
  );
};
