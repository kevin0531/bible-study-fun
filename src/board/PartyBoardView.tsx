import React, { useState } from 'react';
import { Dices, Play, Shield, Sparkles, Star } from 'lucide-react';
import type { MiniGameId, RoomSnapshot } from '../../shared/protocol';
import {
  MATCH_FORMAT_META,
  TEAM_META,
  computeBoardTeamStanding,
  isTeamFormat,
  resolvePlayerTeam,
} from '../../shared/teamUtils';
import { CHARACTERS_BY_ID } from '../data/characters';
import { BOARD_SURPRISE_CARDS } from '../data/traitQuestions';
import { MINI_GAME_REGISTRY, MINI_GAMES_BY_ID } from '../minigames/registry';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { partyAudio } from '../utils/audio';
import { BOARD_TILES, STAR_COST_DUST } from './boardData';

interface PartyBoardViewProps {
  room: RoomSnapshot;
  myPlayerId: string;
  onRollDice: (diceChoice: 'standard' | 'character') => void;
  onAnswerSurpriseQuiz: (optionIndex: 0 | 1) => void;
  onLaunchMiniGame: (gameId?: MiniGameId) => void;
}

const TILE_FILL: Record<string, string> = {
  start: '#DCFCE7',
  grace: '#E0F2FE',
  surprise: '#FEF3C7',
  blessing: '#FCE7F3',
  harmony: '#EDE9FE',
};

export const PartyBoardView: React.FC<PartyBoardViewProps> = ({
  room,
  myPlayerId,
  onRollDice,
  onAnswerSurpriseQuiz,
  onLaunchMiniGame,
}) => {
  const [rolling, setRolling] = useState(false);
  const { board, players } = room;
  const activePlayer = players[board.activeTurnIndex] ?? players[0];
  const isMyTurn = room.phase === 'board_turn' && activePlayer?.id === myPlayerId;
  const isHost = room.hostId === myPlayerId;
  const myPlayer = players.find((p) => p.id === myPlayerId) ?? players[0];
  const myChar = CHARACTERS_BY_ID[myPlayer.characterId];

  const pendingQuizCard =
    board.pendingSurpriseQuiz && board.pendingSurpriseQuiz.playerId === myPlayerId
      ? BOARD_SURPRISE_CARDS.find((c) => c.id === board.pendingSurpriseQuiz?.cardId)
      : null;

  const handleRoll = (choice: 'standard' | 'character') => {
    if (rolling || !isMyTurn) return;
    setRolling(true);
    partyAudio.playDiceTick();
    window.setTimeout(() => partyAudio.playDiceTick(), 110);
    window.setTimeout(() => {
      partyAudio.playMatch(3);
      setRolling(false);
      onRollDice(choice);
    }, 320);
  };

  const nextGameDef = MINI_GAMES_BY_ID[room.selectedGameId];
  const teamMode = isTeamFormat(room.matchFormat);
  const boardTeamStanding = teamMode ? computeBoardTeamStanding(players) : null;
  const myTeam = resolvePlayerTeam(myPlayer);

  return (
    <div className="board-screen">
      {teamMode && boardTeamStanding && (
        <div className="board-team-scoreboard" aria-label="團隊總分對決">
          <div className={`bts-side bts-blue ${myTeam === 'blue' ? 'is-my-team' : ''}`}>
            <strong>
              {TEAM_META.blue.badge} {TEAM_META.blue.name}
              {myTeam === 'blue' ? '（你的隊伍）' : ''}
            </strong>
            <span>
              ⭐ {boardTeamStanding.blue.totalStars} 顆星 ・ ✨ {boardTeamStanding.blue.totalDust} 星塵
            </span>
          </div>
          <span className="bts-vs-pill">
            🚩 {MATCH_FORMAT_META[room.matchFormat].shortLabel} VS
          </span>
          <div className={`bts-side bts-gold ${myTeam === 'gold' ? 'is-my-team' : ''}`}>
            <strong>
              {TEAM_META.gold.badge} {TEAM_META.gold.name}
              {myTeam === 'gold' ? '（你的隊伍）' : ''}
            </strong>
            <span>
              ⭐ {boardTeamStanding.gold.totalStars} 顆星 ・ ✨ {boardTeamStanding.gold.totalDust} 星塵
            </span>
          </div>
        </div>
      )}

      {/* 玩家記分列：清楚標示「你」、所扮演聖經人物、當前位置與誰正在擲骰 */}
      <div className="board-players-strip" aria-label="本局玩家與角色排行">
        {players.map((p, idx) => {
          const active = room.phase === 'board_turn' && idx === board.activeTurnIndex;
          const isMe = p.id === myPlayerId;
          const char = CHARACTERS_BY_ID[p.characterId];
          const pTeam = resolvePlayerTeam(p, idx);
          const currentTileName = BOARD_TILES[p.boardTile]?.name ?? '伊甸起點';
          return (
            <div
              key={p.id}
              className={`board-player-pill ${active ? 'is-active-turn' : ''} ${
                isMe ? 'is-me' : ''
              } ${teamMode ? `is-team-${pTeam}` : ''}`}
            >
              <CharacterAvatar characterId={p.characterId} size={42} />
              <div className="bp-info">
                <div className="bp-name-row">
                  {teamMode && (
                    <span className={`team-inline-chip team-chip-${pTeam}`}>
                      {TEAM_META[pTeam].shortName}
                    </span>
                  )}
                  <strong>
                    {p.name}
                    {p.isBot ? ' 🤖' : ''}
                  </strong>
                  {isMe && <span className="bp-me-badge">你</span>}
                  {active && <span className="bp-turn-badge">🎲 擲骰中</span>}
                </div>
                <span className="bp-role-line" style={{ color: char.accentColor }}>
                  扮演：{char.name} ・ 📍 {currentTileName}
                </span>
                <div className="bp-metrics">
                  <span>⭐ {p.stars}</span>
                  <span>✨ {p.dust}</span>
                  {p.shieldCharges > 0 && (
                    <span title="彩虹護盾">
                      <Shield size={12} /> {p.shieldCharges}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 24 格聖光旅途 SVG 環形棋盤 */}
      <div className="party-card board-map-card">
        <svg
          viewBox="0 0 1000 640"
          className="board-svg"
          role="img"
          aria-label="24 格聖光旅途環形棋盤"
        >
          {/* 地中海溫暖海灣裝飾底板 */}
          <rect x="16" y="16" width="968" height="608" rx="34" fill="#FFF8E6" stroke="#16324F" strokeWidth="6" />
          <ellipse cx="500" cy="322" rx="310" ry="175" fill="#E3F4FE" stroke="#8CCFF8" strokeWidth="4" strokeDasharray="12 10" />

          {/* 棋盤環形連線路徑 */}
          <polygon
            points={BOARD_TILES.map((t) => `${t.x},${t.y}`).join(' ')}
            fill="none"
            stroke="#16324F"
            strokeWidth="12"
            strokeLinejoin="round"
            opacity="0.16"
          />
          <polygon
            points={BOARD_TILES.map((t) => `${t.x},${t.y}`).join(' ')}
            fill="none"
            stroke="#D4A359"
            strokeWidth="5"
            strokeLinejoin="round"
            strokeDasharray="10 8"
          />

          {/* 中央回合與聖光之星指南 */}
          <g transform="translate(500, 315)">
            <rect x="-185" y="-92" width="370" height="184" rx="28" fill="#FFFDF7" stroke="#16324F" strokeWidth="5" />
            <text x="0" y="-44" textAnchor="middle" fill="#16324F" fontSize="22" fontWeight="900">
              聖光旅途考查班
            </text>
            <text x="0" y="-8" textAnchor="middle" fill="#E85D4A" fontSize="28" fontWeight="900">
              第 {board.currentRound} / {board.maxRounds} 回合
            </text>
            <text x="0" y="32" textAnchor="middle" fill="#3B5570" fontSize="18" fontWeight="700">
              集滿 {STAR_COST_DUST} ✨ 經過 🌟 即可點亮聖光之星！
            </text>
            <text x="0" y="64" textAnchor="middle" fill="#1E9E6B" fontSize="16" fontWeight="700">
              目前星位：{BOARD_TILES[board.starTileIndex]?.name}
            </text>
          </g>

          {/* 24 個地標格子 */}
          {BOARD_TILES.map((tile) => {
            const isStarTile = tile.index === board.starTileIndex;
            const occupants = players.filter((p) => p.boardTile === tile.index);
            return (
              <g key={tile.index} transform={`translate(${tile.x}, ${tile.y})`}>
                {isStarTile && (
                  <circle
                    r="42"
                    fill="#F5A623"
                    opacity="0.32"
                    className="star-beacon-ring"
                  />
                )}
                <circle
                  r={isStarTile ? 33 : 28}
                  fill={isStarTile ? '#FFE082' : TILE_FILL[tile.kind]}
                  stroke={isStarTile ? '#D97706' : '#16324F'}
                  strokeWidth={isStarTile ? 5 : 3.5}
                />
                <text
                  x="0"
                  y="6"
                  textAnchor="middle"
                  fontSize={isStarTile ? '26' : '22'}
                >
                  {isStarTile ? '🌟' : tile.icon}
                </text>
                <text
                  x="0"
                  y={tile.y < 320 ? -36 : 46}
                  textAnchor="middle"
                  fill="#16324F"
                  fontSize="13.5"
                  fontWeight="800"
                >
                  {tile.name}
                </text>

                {/* 站在這格的玩家棋子（自己的棋子特別加上金色外框與「▼ 你」旗標，一眼辨識！） */}
                {occupants.map((occ, idx) => {
                  const char = CHARACTERS_BY_ID[occ.characterId];
                  const isMe = occ.id === myPlayerId;
                  const isActiveTurn =
                    room.phase === 'board_turn' && activePlayer?.id === occ.id;
                  const cols = Math.min(4, occupants.length);
                  const row = Math.floor(idx / 4);
                  const col = idx % 4;
                  const rowCount = row === 0 ? cols : occupants.length - 4;
                  const offsetX = (col - (rowCount - 1) / 2) * 26;
                  const baseOffsetY = tile.y < 320 ? 24 : -24;
                  const offsetY = baseOffsetY + (tile.y < 320 ? row * 24 : -row * 24);
                  return (
                    <g key={occ.id} transform={`translate(${offsetX}, ${offsetY})`}>
                      {isActiveTurn && (
                        <circle
                          r="23"
                          fill="#F5A623"
                          opacity="0.4"
                          className="star-beacon-ring"
                        />
                      )}
                      {isMe ? (
                        <circle r="19" fill="none" stroke="#F5A623" strokeWidth="4" />
                      ) : teamMode ? (
                        <circle
                          r="17"
                          fill="none"
                          stroke={TEAM_META[resolvePlayerTeam(occ)].borderColor}
                          strokeWidth="3.5"
                        />
                      ) : null}
                      <circle
                        r={isMe ? 15.5 : 13.5}
                        fill={char.color}
                        stroke="#16324F"
                        strokeWidth="3"
                      />
                      <text
                        x="0"
                        y="4.5"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={isMe ? '13.5' : '12'}
                        fontWeight="900"
                      >
                        {char.name.slice(0, 1)}
                      </text>
                      {isMe && (
                        <g transform="translate(0, -25)">
                          <rect
                            x="-16"
                            y="-10"
                            width="32"
                            height="18"
                            rx="9"
                            fill="#16324F"
                            stroke="#F5A623"
                            strokeWidth="2"
                          />
                          <text
                            x="0"
                            y="3"
                            textAnchor="middle"
                            fill="#FFE082"
                            fontSize="11"
                            fontWeight="900"
                          >
                            你
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>

        <div className="board-legend-bar">
          <span>
            <strong style={{ color: myChar.accentColor }}>● 你的棋子（{myChar.name}）</strong>：頭頂標示「你」＋金色外框
          </span>
          <span>🌟 集滿 {STAR_COST_DUST} ✨ 經過星位即點亮聖光之星</span>
        </div>
      </div>

      {/* 最新擲骰動態快報 */}
      {board.lastDiceEvent && (
        <div className={`dice-banner ${board.lastDiceEvent.claimedStar ? 'is-star' : ''}`}>
          <CharacterAvatar characterId={board.lastDiceEvent.characterId} size={42} />
          <div className="dice-banner-text">
            <strong>
              {board.lastDiceEvent.playerName} 擲出【{board.lastDiceEvent.faceLabel}】→ 抵達「
              {board.lastDiceEvent.tileName}」
            </strong>
            <span>{board.lastDiceEvent.summary}</span>
          </div>
        </div>
      )}

      {/* 互動操作面板（擲骰 / 驚喜題 / 本輪小遊戲開戰） */}
      {room.phase === 'minigame_intro' ? (
        <section className="party-card minigame-launch-card">
          <div className="launch-header">
            <span className="launch-icon">{nextGameDef.icon}</span>
            <div>
              <span className="mini-chip chip-gold">第 {board.currentRound} 回合小遊戲對決</span>
              <h3>{nextGameDef.title}</h3>
              <p>{nextGameDef.howToPlay}</p>
            </div>
          </div>

          {isHost ? (
            <div className="launch-host-controls">
              <div className="quick-swap-row">
                <span>房主可換款：</span>
                {MINI_GAME_REGISTRY.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`swap-chip ${g.id === room.selectedGameId ? 'is-selected' : ''}`}
                    onClick={() => onLaunchMiniGame(g.id)}
                  >
                    {g.icon} {g.shortTitle}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="party-btn btn-green btn-lg"
                onClick={() => {
                  partyAudio.playStarFanfare();
                  onLaunchMiniGame(room.selectedGameId);
                }}
              >
                <Play size={20} /> 開始本輪小遊戲！（第 1 名 +10 星塵）
              </button>
            </div>
          ) : (
            <div className="waiting-pill">⏳ 等待房主開始本輪小遊戲…</div>
          )}
        </section>
      ) : pendingQuizCard && pendingQuizCard.quizOptions ? (
        <section className="party-card surprise-quiz-card">
          <span className="mini-chip chip-gold">❓ 經卷驚喜快問快答（答對 +{pendingQuizCard.value} 星塵）</span>
          <h3>{pendingQuizCard.quizQuestion}</h3>
          <div className="quiz-opt-row">
            {pendingQuizCard.quizOptions.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                className="party-btn btn-cream"
                onClick={() => {
                  partyAudio.playMatch(2);
                  onAnswerSurpriseQuiz(idx as 0 | 1);
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </section>
      ) : isMyTurn ? (
        <section className="party-card dice-controls-card">
          <div className="dice-controls-head dice-head-with-avatar">
            <CharacterAvatar characterId={myPlayer.characterId} size={50} />
            <div>
              <div className="dice-role-row">
                <strong>
                  <Sparkles size={17} /> 輪到你擲骰了，{myPlayer.name}！
                </strong>
                <span className="mini-chip" style={{ backgroundColor: myChar.color, color: '#FFF' }}>
                  扮演：{myChar.name}
                </span>
              </div>
              <span>要擲標準 1～6 骰，還是 {myChar.name} 專屬「{myChar.customDiceName}」？</span>
            </div>
          </div>
          <div className="dice-buttons-grid">
            <button
              type="button"
              disabled={rolling}
              className="party-btn btn-cream dice-action-btn"
              onClick={() => handleRoll('standard')}
            >
              <div className="dice-btn-top">
                <Dices size={20} />
                <strong>普通骰子</strong>
              </div>
              <div className="dice-face-preview">1 ・ 2 ・ 3 ・ 4 ・ 5 ・ 6</div>
            </button>

            <button
              type="button"
              disabled={rolling}
              className="party-btn btn-amber dice-action-btn"
              onClick={() => handleRoll('character')}
            >
              <div className="dice-btn-top">
                <Star size={20} />
                <strong>{myChar.customDiceName}</strong>
              </div>
              <div className="dice-face-preview">
                {myChar.customDice.map((f) => f.label).join('・')}
              </div>
            </button>
          </div>
        </section>
      ) : (
        <div className="party-card waiting-turn-card">
          <CharacterAvatar characterId={activePlayer.characterId} size={42} />
          <div>
            <strong>
              ⏳ 目前輪到「{activePlayer.name}」擲骰前進…
            </strong>
            <p>所有玩家走完這回合就會一起進入聖經小遊戲搶星塵！</p>
          </div>
        </div>
      )}
    </div>
  );
};
