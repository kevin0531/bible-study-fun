import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import type { ChatMessage } from '../../shared/protocol';
import { CHARACTERS_BY_ID } from '../data/characters';
import { partyAudio } from '../utils/audio';
import { CharacterAvatar } from './CharacterAvatar';

const QUICK_PHRASES = [
  '👋 大家好！',
  '🙏 準備好了！',
  '👍 加油加油！',
  '🎉 太棒了！',
  '😄 哈哈好有趣',
  '✨ 開始吧！',
];

interface RoomChatPanelProps {
  messages: ChatMessage[];
  myPlayerId: string;
  roomCode: string;
  variant: 'inline' | 'modal';
  onSend: (text: string) => void;
  onClose?: () => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const RoomChatPanel: React.FC<RoomChatPanelProps> = ({
  messages,
  myPlayerId,
  roomCode,
  variant,
  onSend,
  onClose,
}) => {
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    if (variant === 'modal') {
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [variant]);

  const submitText = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    partyAudio.playTap();
    onSend(cleaned);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    submitText(draft);
    setDraft('');
  };

  const content = (
    <section
      className={`party-card room-chat-card ${variant === 'modal' ? 'modal-sheet chat-modal' : ''}`}
      aria-label="房間即時聊天室"
    >
      <div className="chat-header">
        <div className="chat-header-left">
          <MessageCircle size={20} />
          <strong>房間聊天室（{roomCode}）</strong>
          <span className="mini-chip chip-cream">{messages.length} 則訊息</span>
        </div>
        {variant === 'modal' && onClose && (
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉聊天室">
            <X size={20} />
          </button>
        )}
      </div>

      <div className="chat-messages-box" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <div className="chat-empty">
            💬 還沒人說話，點下方快捷語或打字跟大家打聲招呼吧！
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.playerId === myPlayerId;
            const char = CHARACTERS_BY_ID[m.characterId];
            return (
              <div key={m.id} className={`chat-row ${isMe ? 'is-me' : ''}`}>
                {!isMe && <CharacterAvatar characterId={m.characterId} size={32} />}
                <div className="chat-bubble-wrap">
                  <div className="chat-meta">
                    <strong>{isMe ? `${m.playerName}（你）` : m.playerName}</strong>
                    <span className="chat-char-tag">{char?.name}</span>
                    <time>{formatTime(m.ts)}</time>
                  </div>
                  <div className="chat-bubble">{m.text}</div>
                </div>
                {isMe && <CharacterAvatar characterId={m.characterId} size={32} />}
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* 快捷短語列（長輩與小朋友一按就能送出） */}
      <div className="chat-quick-row" aria-label="快捷互動短語">
        {QUICK_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            className="chat-quick-pill"
            onClick={() => submitText(phrase)}
          >
            {phrase}
          </button>
        ))}
      </div>

      <form className="chat-input-form" onSubmit={handleFormSubmit}>
        <input
          ref={inputRef}
          type="text"
          className="name-input chat-text-input"
          value={draft}
          maxLength={120}
          placeholder="輸入訊息和房間夥伴聊天…"
          aria-label="聊天室訊息輸入框"
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          type="submit"
          className="party-btn btn-green btn-sm chat-send-btn"
          disabled={!draft.trim()}
        >
          <Send size={16} /> 送出
        </button>
      </form>
    </section>
  );

  if (variant === 'modal') {
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="房間即時聊天室">
        {content}
      </div>
    );
  }

  return content;
};
