import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Radio, Send, Sparkles, Users } from 'lucide-react';
import { MAX_ACTIVE_ROOMS, type HubSnapshot, type RoomDirectoryItem } from '../../shared/protocol';
import { MATCH_FORMAT_META, isTeamFormat } from '../../shared/teamUtils';
import { MINI_GAMES_BY_ID } from '../minigames/registry';
import type { HubStatus } from '../network/hubClient';
import { partyAudio } from '../utils/audio';
import { CharacterAvatar } from './CharacterAvatar';

const HUB_QUICK_PHRASES = [
  '👋 大家好！',
  '🙋 有人要開桌嗎？',
  '🎲 來玩大富翁！',
  '🃏 來玩翻翻樂！',
  '📖 平安喜樂！',
];

interface MainLobbyHubProps {
  hub: HubSnapshot;
  hubStatus: HubStatus;
  defaultSenderName: string;
  joinCodeInput: string;
  onJoinCodeInputChange: (val: string) => void;
  onJoinCodeSubmit: (e?: React.FormEvent) => void;
  onJoinRoomFromDirectory: (code: string, isFinishedRound: boolean) => void;
  onSendHubChat: (senderName: string, text: string) => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const MainLobbyHub: React.FC<MainLobbyHubProps> = ({
  hub,
  hubStatus,
  defaultSenderName,
  joinCodeInput,
  onJoinCodeInputChange,
  onJoinCodeSubmit,
  onJoinRoomFromDirectory,
  onSendHubChat,
}) => {
  const [senderName, setSenderName] = useState<string>(() =>
    defaultSenderName === '星光旅人' ? '' : defaultSenderName,
  );
  const [draft, setDraft] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (defaultSenderName && defaultSenderName !== '星光旅人' && !senderName) {
      setSenderName(defaultSenderName);
    }
  }, [defaultSenderName, senderName]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [hub.chat.length]);

  const sendMessage = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    partyAudio.playTap();
    const displayName = senderName.trim() || '考查班訪客';
    onSendHubChat(displayName, cleaned);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(draft);
    setDraft('');
  };

  const renderRoomAction = (item: RoomDirectoryItem) => {
    if (item.status === 'finished' && item.joinable) {
      return (
        <button
          type="button"
          className="party-btn btn-amber btn-sm room-dir-cta"
          onClick={() => onJoinRoomFromDirectory(item.code, true)}
        >
          <Sparkles size={15} /> 選角加入下一局
        </button>
      );
    }
    if (item.status === 'waiting' && item.joinable) {
      return (
        <button
          type="button"
          className="party-btn btn-green btn-sm room-dir-cta"
          onClick={() => onJoinRoomFromDirectory(item.code, false)}
        >
          <Sparkles size={15} /> 選角加入
        </button>
      );
    }
    return (
      <span className="room-dir-busy-pill">
        {item.playerCount >= item.maxPlayers ? '人數已滿' : '進行中・結束可加入'}
      </span>
    );
  };

  return (
    <section className="main-hub-grid" aria-label="考查班大廳互動區">
      {/* 左／上：即時房間遊戲狀態看板 */}
      <div className="party-card hub-rooms-card">
        <div className="hub-card-head">
          <div className="hub-head-title">
            <Radio size={18} />
            <h3>即時房間動態</h3>
            <span className="mini-chip chip-teal">
              {hubStatus === 'connected'
                ? `🟢 線上 ${hub.onlineCount} 人`
                : hubStatus === 'connecting'
                  ? '🟡 連線大廳中…'
                  : '⚪ 本機待命'}
            </span>
          </div>
          <span className="mini-chip chip-cream">
            {hub.rooms.length} / {MAX_ACTIVE_ROOMS} 間房間
          </span>
        </div>

        {hub.rooms.length === 0 ? (
          <div className="hub-rooms-empty">
            <strong>目前還沒有進行中的公開房間</strong>
            <p>點上方「開多人房邀好友」建立第一間房間，親友就能在這裡直接看到狀態並選角加入！</p>
          </div>
        ) : (
          <div className="room-directory-list" role="list">
            {hub.rooms.map((item) => {
              const gameDef = MINI_GAMES_BY_ID[item.selectedGameId];
              return (
                <div
                  key={item.code}
                  role="listitem"
                  className={`room-dir-item status-${item.status}`}
                >
                  <div className="room-dir-header">
                    <CharacterAvatar characterId={item.hostCharacterId} size={42} />
                    <div className="room-dir-info">
                      <div className="room-dir-top">
                        <span className="room-dir-code">{item.code}</span>
                        {isTeamFormat(item.matchFormat) && (
                          <span className="room-dir-team-tag">
                            🚩 {MATCH_FORMAT_META[item.matchFormat!].shortLabel}
                          </span>
                        )}
                        <strong>
                          {item.mode === 'board'
                            ? '🎲 聖光旅途大富翁'
                            : `${gameDef?.icon ?? '🎮'} ${gameDef?.title ?? '聖經小遊戲'}`}
                        </strong>
                      </div>
                      <div className="room-dir-meta">
                        <span>房主：{item.hostName}</span>
                        <span>
                          <Users size={12} /> {item.playerCount}/{item.maxPlayers} 人
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="room-dir-footer">
                    <span className={`room-status-pill pill-status-${item.status}`}>
                      {item.status === 'waiting'
                        ? '🟢 '
                        : item.status === 'finished'
                          ? '🏁 '
                          : '🎮 '}
                      {item.statusLabel}
                    </span>
                    <div className="room-dir-action">{renderRoomAction(item)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 手動輸入 4 碼房號快速加入 */}
        <form className="hub-code-inline-form" onSubmit={onJoinCodeSubmit}>
          <span className="hub-code-label">🔗 已有 4 碼房號？</span>
          <div className="join-controls">
            <input
              type="text"
              className="code-input code-input-sm"
              value={joinCodeInput}
              maxLength={6}
              placeholder="輸入 4 碼"
              aria-label="4 碼房間代碼"
              onChange={(e) => onJoinCodeInputChange(e.target.value.toUpperCase())}
            />
            <button type="submit" className="party-btn btn-amber btn-sm">
              選角加入
            </button>
          </div>
        </form>
      </div>

      {/* 右／下：考查班大廳主聊天室 */}
      <div className="party-card hub-chat-card" aria-label="大廳主聊天室">
        <div className="hub-card-head">
          <div className="hub-head-title">
            <MessageCircle size={18} />
            <h3>大廳主聊天室</h3>
          </div>
          <span className="mini-chip chip-cream">{hub.chat.length} 則訊息</span>
        </div>

        <div className="chat-messages-box hub-chat-box" role="log" aria-live="polite">
          {hub.chat.length === 0 ? (
            <div className="chat-empty">
              💬 歡迎來到聖經考查趣大廳！發句話揪大家一起開桌吧～
            </div>
          ) : (
            hub.chat.map((m) => (
              <div key={m.id} className="chat-row">
                {m.characterId ? (
                  <CharacterAvatar characterId={m.characterId} size={30} />
                ) : (
                  <span className="hub-guest-dot" aria-hidden="true">
                    🌟
                  </span>
                )}
                <div className="chat-bubble-wrap">
                  <div className="chat-meta">
                    <strong>{m.senderName}</strong>
                    <time>{formatTime(m.ts)}</time>
                  </div>
                  <div className="chat-bubble">{m.text}</div>
                </div>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="chat-quick-row" aria-label="大廳快捷揪團語">
          {HUB_QUICK_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              className="chat-quick-pill"
              onClick={() => sendMessage(phrase)}
            >
              {phrase}
            </button>
          ))}
        </div>

        <form className="hub-chat-form" onSubmit={handleChatSubmit}>
          <input
            type="text"
            className="name-input hub-name-mini"
            value={senderName}
            maxLength={14}
            placeholder="你的名字"
            aria-label="大廳聊天稱呼"
            onChange={(e) => setSenderName(e.target.value)}
          />
          <input
            type="text"
            className="name-input chat-text-input"
            value={draft}
            maxLength={120}
            placeholder="在大廳聊天或揪人開房…"
            aria-label="大廳主聊天室輸入框"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            type="submit"
            className="party-btn btn-green btn-sm chat-send-btn"
            disabled={!draft.trim()}
          >
            <Send size={15} /> 送出
          </button>
        </form>
      </div>
    </section>
  );
};
