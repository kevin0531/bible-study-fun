import React from 'react';
import { BookOpen, ExternalLink, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import type { MiniGameId, RoomSnapshot } from '../../shared/protocol';
import {
  MATCH_FORMAT_META,
  TEAM_META,
  computeBoardTeamStanding,
  computeMiniGameTeamStanding,
  isTeamFormat,
  resolvePlayerTeam,
} from '../../shared/teamUtils';
import { STUDY_BIBLE_INDEX_URL } from '../data/bibleBooks';
import { CHARACTERS_BY_ID } from '../data/characters';
import { MINI_GAME_REGISTRY, MINI_GAMES_BY_ID } from '../minigames/registry';
import { CharacterAvatar } from './CharacterAvatar';

interface MatchSummaryModalProps {
  room: RoomSnapshot;
  myPlayerId: string;
  onContinueBoard: () => void;
  onPlayNextFreeGame: (nextId: MiniGameId) => void;
  onReturnLobby: () => void;
  onExitHome: () => void;
}

export const MatchSummaryModal: React.FC<MatchSummaryModalProps> = ({
  room,
  myPlayerId,
  onContinueBoard,
  onPlayNextFreeGame,
  onReturnLobby,
  onExitHome,
}) => {
  const isHost = room.hostId === myPlayerId;
  const isFinal = room.phase === 'party_finished';
  const teamMode = isTeamFormat(room.matchFormat);
  const activeGameDef = room.activeMiniGame
    ? MINI_GAMES_BY_ID[room.activeMiniGame.gameId]
    : MINI_GAMES_BY_ID[room.selectedGameId];

  const finalStandings = [...room.players].sort(
    (a, b) => b.stars - a.stars || b.dust - a.dust || b.totalMiniGameScore - a.totalMiniGameScore,
  );
  const boardTeamStanding = teamMode && isFinal ? computeBoardTeamStanding(room.players) : null;
  const miniTeamStanding =
    teamMode && !isFinal
      ? computeMiniGameTeamStanding(room.players, room.activeMiniGame?.rankings)
      : null;

  const medals = ['🥇', '🥈', '🥉'];
  const rankedIds = new Set((room.activeMiniGame?.rankings ?? []).map((r) => r.playerId));
  const nextRoundJoiners = !isFinal
    ? room.players.filter((p) => !p.isBot && !rankedIds.has(p.id))
    : [];
  const amNewJoiner = nextRoundJoiners.some((p) => p.id === myPlayerId);
  const hasRecordedHumanScore = isFinal
    ? room.players.some(
        (p) => !p.isBot && p.totalMiniGameScore + p.stars * 120 + p.dust * 5 > 0,
      )
    : (room.activeMiniGame?.rankings ?? []).some((r) => {
        const pl = room.players.find((p) => p.id === r.playerId);
        return Boolean(pl) && !pl!.isBot && r.score > 0;
      });

  return (
    <div className="summary-screen">
      <section className="party-card summary-hero-card">
        <span className="mini-chip chip-gold">
          {isFinal
            ? teamMode
              ? `👑 ${MATCH_FORMAT_META[room.matchFormat].label} 終局頒獎典禮`
              : '👑 聖光旅途考查班終局頒獎典禮'
            : teamMode
              ? `🚩 ${MATCH_FORMAT_META[room.matchFormat].shortLabel}・${activeGameDef.icon} ${activeGameDef.title} 結算`
              : `${activeGameDef.icon} ${activeGameDef.title} 結算`}
        </span>

        {teamMode && isFinal && boardTeamStanding ? (
          <div className="team-result-banner">
            <h2>
              {boardTeamStanding.winner === 'tie'
                ? '🤝 藍隊與金隊平分秋色！'
                : `🏆 團隊總冠軍：${TEAM_META[boardTeamStanding.winner].badge} ${TEAM_META[boardTeamStanding.winner].name}！`}
            </h2>
            <div className="team-result-cards">
              {(['blue', 'gold'] as const).map((tid) => {
                const side = boardTeamStanding[tid];
                const meta = TEAM_META[tid];
                const isWinner = boardTeamStanding.winner === tid;
                return (
                  <div
                    key={tid}
                    className={`team-result-card trc-${tid} ${isWinner ? 'is-winner' : ''}`}
                  >
                    <div className="trc-head">
                      <strong>
                        {meta.badge} {meta.name}
                      </strong>
                      {isWinner && <span className="mini-chip chip-gold">👑 優勝</span>}
                    </div>
                    <div className="trc-score-big">
                      ⭐ {side.totalStars} 顆星 ・ ✨ {side.totalDust}
                    </div>
                    <span className="trc-mvp">
                      小遊戲總分 {side.totalMiniGameScore} ・ 隊內 MVP：{side.mvpName || '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : teamMode && !isFinal && miniTeamStanding ? (
          <div className="team-result-banner">
            <h2>
              {miniTeamStanding.winner === 'tie'
                ? '🤝 本場藍隊與金隊打成平手！'
                : `🏆 ${TEAM_META[miniTeamStanding.winner].badge} ${TEAM_META[miniTeamStanding.winner].name} 勝出！`}
            </h2>
            <div className="team-result-cards">
              {(['blue', 'gold'] as const).map((tid) => {
                const side = miniTeamStanding[tid];
                const meta = TEAM_META[tid];
                const isWinner = miniTeamStanding.winner === tid;
                return (
                  <div
                    key={tid}
                    className={`team-result-card trc-${tid} ${isWinner ? 'is-winner' : ''}`}
                  >
                    <div className="trc-head">
                      <strong>
                        {meta.badge} {meta.name}
                      </strong>
                      {isWinner && <span className="mini-chip chip-gold">+3 ✨ 全隊加碼</span>}
                    </div>
                    <div className="trc-score-big">{side.totalScore} 分</div>
                    <span className="trc-mvp">
                      隊內 MVP：{side.mvpName || '—'}（{side.mvpScore} 分）
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : isFinal && finalStandings[0] ? (
          <div className="champion-banner">
            <CharacterAvatar characterId={finalStandings[0].characterId} size={88} />
            <div>
              <h2>🏆 總冠軍：{finalStandings[0].name}！</h2>
              <p>
                帶領「{CHARACTERS_BY_ID[finalStandings[0].characterId].name}」摘下 ⭐{' '}
                {finalStandings[0].stars} 顆聖光之星、✨ {finalStandings[0].dust} 星塵！
              </p>
            </div>
          </div>
        ) : (
          <h2>
            <Trophy size={26} /> 本場積分排行榜
          </h2>
        )}

        {/* 終局 Bonus Stars 加碼獎 */}
        {isFinal && room.bonusAwards.length > 0 && (
          <div className="bonus-awards-box">
            <h3>🌟 終局加碼星光獎</h3>
            <div className="bonus-awards-grid">
              {room.bonusAwards.map((award) => {
                const winner = room.players.find((p) => p.id === award.playerId);
                return (
                  <div key={award.title} className="bonus-award-tile">
                    <span className="ba-icon">{award.icon}</span>
                    <div>
                      <strong>
                        {award.title}：{winner?.name ?? '旅人'}
                      </strong>
                      <p>{award.reason}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 排行列表 */}
        <div className="rankings-list">
          {isFinal
            ? finalStandings.map((p, idx) => {
                const pTeam = resolvePlayerTeam(p, idx);
                return (
                  <div
                    key={p.id}
                    className={`ranking-row ${p.id === myPlayerId ? 'is-me' : ''}`}
                  >
                    <span className="rank-medal">{medals[idx] ?? `#${idx + 1}`}</span>
                    <CharacterAvatar characterId={p.characterId} size={44} />
                    <div className="rank-meta">
                      <strong>
                        {teamMode && (
                          <span className={`team-inline-chip team-chip-${pTeam}`}>
                            {TEAM_META[pTeam].shortName}
                          </span>
                        )}{' '}
                        {p.name}（{CHARACTERS_BY_ID[p.characterId].name}）
                      </strong>
                      <span>小遊戲總分 {p.totalMiniGameScore} 分</span>
                    </div>
                    <div className="rank-rewards">
                      <strong>⭐ {p.stars}</strong>
                      <span>✨ {p.dust}</span>
                    </div>
                  </div>
                );
              })
            : (room.activeMiniGame?.rankings ?? []).map((r, idx) => {
                const matchedPl = room.players.find((p) => p.id === r.playerId);
                const rTeam = r.team ?? (matchedPl ? resolvePlayerTeam(matchedPl, idx) : 'blue');
                return (
                  <div
                    key={r.playerId}
                    className={`ranking-row ${r.playerId === myPlayerId ? 'is-me' : ''}`}
                  >
                    <span className="rank-medal">{medals[idx] ?? `#${r.rank}`}</span>
                    <CharacterAvatar characterId={r.characterId} size={44} />
                    <div className="rank-meta">
                      <strong>
                        {teamMode && (
                          <span className={`team-inline-chip team-chip-${rTeam}`}>
                            {TEAM_META[rTeam].shortName}
                          </span>
                        )}{' '}
                        {r.name}（{CHARACTERS_BY_ID[r.characterId].name}）
                      </strong>
                      <span>本場得分 {r.score} 分</span>
                    </div>
                    <div className="rank-rewards">
                      <strong>+{r.dustEarned} ✨</strong>
                    </div>
                  </div>
                );
              })}
        </div>

        {/* 本局結束後新選角加入準備下一局的夥伴提示 */}
        {nextRoundJoiners.length > 0 && (
          <div className="next-round-joiners-bar" role="status">
            <strong>
              {amNewJoiner
                ? '✅ 你已選好角色加入本房，準備參加下一局！'
                : '🎉 有新夥伴加入準備下一局：'}
            </strong>
            <div className="joiner-chips">
              {nextRoundJoiners.map((p) => (
                <span key={p.id} className="mini-chip chip-green">
                  <CharacterAvatar characterId={p.characterId} size={20} />
                  {p.name}（{CHARACTERS_BY_ID[p.characterId].name}）
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 每日高分榜自動登錄提醒 */}
        {!amNewJoiner && hasRecordedHumanScore && (
          <div className="lb-recorded-pill" role="status">
            🏆 本場真人成績已自動登錄首頁「每日高分排行榜 TOP 6」！
          </div>
        )}

        {/* JW.ORG 影片延伸閱讀鼓勵條 */}
        <div className="study-cta-bar">
          <div>
            <strong>🎬 遊戲後一起看聖經影片吧！</strong>
            <span>前往 JW.ORG 多媒體圖書館，欣賞剛才遇見的聖經人物故事與相關影片。</span>
          </div>
          <a
            href={STUDY_BIBLE_INDEX_URL}
            target="_blank"
            rel="noreferrer"
            className="party-btn btn-teal btn-sm"
          >
            <BookOpen size={16} /> 打開 JW.ORG 影片 <ExternalLink size={14} />
          </a>
        </div>

        {/* 下一步行動按鈕（不拆房直接續戰或換下一款遊戲！） */}
        <div className="summary-actions">
          {isFinal ? (
            <>
              {isHost ? (
                <button type="button" className="party-btn btn-green btn-lg" onClick={onReturnLobby}>
                  <RotateCcw size={18} /> 回到房間再玩一局
                </button>
              ) : (
                <div className="waiting-pill">⏳ 等待房主回到房間開啟下一局…</div>
              )}
              <button type="button" className="party-btn btn-cream" onClick={onExitHome}>
                <Home size={18} /> 返回首頁
              </button>
            </>
          ) : room.mode === 'board' ? (
            isHost ? (
              <button type="button" className="party-btn btn-green btn-lg" onClick={onContinueBoard}>
                <Play size={20} />{' '}
                {room.board.currentRound >= room.board.maxRounds
                  ? '揭曉終局加碼大獎與總冠軍！'
                  : `進入第 ${room.board.currentRound + 1} 回合棋盤！`}
              </button>
            ) : (
              <div className="waiting-pill">⏳ 等待房主回到棋盤繼續下一回合…</div>
            )
          ) : (
            <div className="freeplay-next-wrap">
              {isHost ? (
                <>
                  <div className="quick-swap-row">
                    <span>免重開房間，直接換玩下一款：</span>
                    {MINI_GAME_REGISTRY.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        className="party-btn btn-cream btn-sm"
                        onClick={() => onPlayNextFreeGame(g.id)}
                      >
                        {g.icon} {g.shortTitle}
                      </button>
                    ))}
                  </div>
                  <div className="summary-btn-pair">
                    <button
                      type="button"
                      className="party-btn btn-green"
                      onClick={() => onPlayNextFreeGame(room.selectedGameId)}
                    >
                      <RotateCcw size={18} /> 再玩一次
                    </button>
                    {room.code !== 'SOLO' && (
                      <button type="button" className="party-btn btn-amber" onClick={onReturnLobby}>
                        回房間換桌遊模式
                      </button>
                    )}
                    <button type="button" className="party-btn btn-cream" onClick={onExitHome}>
                      <Home size={18} /> 回首頁
                    </button>
                  </div>
                </>
              ) : (
                <div className="waiting-pill">⏳ 等待房主挑選下一款小遊戲…</div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
