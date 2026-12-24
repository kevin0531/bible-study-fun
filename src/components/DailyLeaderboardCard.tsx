import React, { useState } from 'react';
import { Calendar, Flame, Trophy } from 'lucide-react';
import { formatDateKeyLabel, getTopSixLeaderboard } from '../../shared/leaderboard';
import type { DailyLeaderboardEntry, LeaderboardCategory } from '../../shared/protocol';
import { CHARACTERS_BY_ID } from '../data/characters';
import { partyAudio } from '../utils/audio';
import { CharacterAvatar } from './CharacterAvatar';

interface DailyLeaderboardCardProps {
  entries: DailyLeaderboardEntry[];
  dateKey: string;
  myPlayerName: string;
}

type LeaderboardFilter = 'all' | LeaderboardCategory;

const FILTER_TABS: { id: LeaderboardFilter; label: string }[] = [
  { id: 'all', label: '🏆 全部 TOP 6' },
  { id: 'board', label: '🎲 大富翁' },
  { id: 'minigame', label: '🎮 小遊戲' },
];

function formatClock(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const DailyLeaderboardCard: React.FC<DailyLeaderboardCardProps> = ({
  entries,
  dateKey,
  myPlayerName,
}) => {
  const [filter, setFilter] = useState<LeaderboardFilter>('all');
  const topSix = getTopSixLeaderboard(entries, dateKey, filter);
  const medals = ['🥇', '🥈', '🥉'];
  const normalizedMe = myPlayerName.trim().toLowerCase();

  return (
    <section className="party-card daily-lb-card" aria-label="每日高分排行榜 TOP 6">
      <div className="daily-lb-head">
        <div className="daily-lb-title-wrap">
          <span className="daily-lb-emblem" aria-hidden="true">
            <Trophy size={20} />
          </span>
          <div>
            <div className="daily-lb-title-row">
              <h3>每日高分排行榜 TOP 6</h3>
              <span className="mini-chip chip-gold">
                <Calendar size={12} /> {formatDateKeyLabel(dateKey)}
              </span>
            </div>
            <p className="daily-lb-sub">
              完賽自動記分並同步大廳（同名字或同 IP 僅保留最高分 1 筆）・每日 00:00 自動重置
            </p>
          </div>
        </div>

        <div className="daily-lb-tabs" role="tablist" aria-label="排行榜篩選">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`swap-chip ${filter === tab.id ? 'is-selected' : ''}`}
              onClick={() => {
                partyAudio.playTap();
                setFilter(tab.id);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {topSix.length === 0 ? (
        <div className="daily-lb-empty">
          <strong>🌟 今日冠軍寶座虛位以待！</strong>
          <p>完成任一場大富翁或聖經小遊戲，你的最高分數就會立刻登上今日 TOP 6 榜單！</p>
        </div>
      ) : (
        <ol className={`daily-lb-list ${topSix.length <= 3 ? 'is-compact-list' : ''}`}>
          {topSix.map((item, idx) => {
            const char = CHARACTERS_BY_ID[item.characterId];
            const isMe =
              Boolean(normalizedMe) &&
              normalizedMe !== '星光旅人' &&
              item.playerName.trim().toLowerCase() === normalizedMe;
            const rankClass =
              idx === 0
                ? 'rank-1'
                : idx === 1
                  ? 'rank-2'
                  : idx === 2
                    ? 'rank-3'
                    : 'rank-rest';

            return (
              <li
                key={item.id}
                className={`daily-lb-row ${rankClass} ${isMe ? 'is-me' : ''}`}
              >
                <span className="daily-lb-rank" aria-label={`第 ${idx + 1} 名`}>
                  {medals[idx] ?? `#${idx + 1}`}
                </span>

                <CharacterAvatar characterId={item.characterId} size={40} />

                <div className="daily-lb-info">
                  <div className="daily-lb-name-line">
                    <strong>{item.playerName}</strong>
                    <span className="daily-lb-char-tag">{char?.name ?? '聖經旅人'}</span>
                    {isMe && <span className="mini-chip chip-green">你</span>}
                  </div>
                  <div className="daily-lb-meta">
                    <span className="daily-lb-source-pill">
                      {item.category === 'board' ? '🎲 ' : '🎮 '}
                      {item.sourceLabel}
                    </span>
                    <time>{formatClock(item.ts)}</time>
                  </div>
                </div>

                <div className="daily-lb-score">
                  <Flame size={15} />
                  <strong>{item.score.toLocaleString()}</strong>
                  <span>分</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
