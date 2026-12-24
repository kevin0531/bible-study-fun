import React, { useState } from 'react';
import { BookOpen, ExternalLink, X } from 'lucide-react';
import {
  BIBLE_BOOKS,
  BIBLE_BOOKS_BY_ID,
  STUDY_BIBLE_INDEX_URL,
  getStudyBibleBookUrl,
} from '../data/bibleBooks';
import { CHARACTERS } from '../data/characters';
import { CharacterAvatar } from './CharacterAvatar';

interface BibleCodexModalProps {
  exploredBookIds: string[];
  onClose: () => void;
}

export const BibleCodexModal: React.FC<BibleCodexModalProps> = ({
  exploredBookIds,
  onClose,
}) => {
  const [tab, setTab] = useState<'characters' | 'books'>('characters');
  const [bookFilter, setBookFilter] = useState<'all' | 'hebrew' | 'greek'>('all');
  const exploredSet = new Set(exploredBookIds);

  const visibleBooks = BIBLE_BOOKS.filter((b) =>
    bookFilter === 'all' ? true : b.testament === bookFilter,
  );

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="精讀本聖經人物與卷目圖鑑">
      <div className="party-card modal-sheet codex-modal">
        <div className="modal-head">
          <div>
            <h2>📖 精讀本聖經圖鑑</h2>
            <p>邊玩邊認識聖經人物特質，點擊即可前往 JW.ORG《精讀本聖經》深入閱讀！</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉圖鑑">
            <X size={20} />
          </button>
        </div>

        <div className="codex-tabs">
          <button
            type="button"
            className={`mode-tab ${tab === 'characters' ? 'is-active' : ''}`}
            onClick={() => setTab('characters')}
          >
            🌟 聖經人物小卡（10）
          </button>
          <button
            type="button"
            className={`mode-tab ${tab === 'books' ? 'is-active' : ''}`}
            onClick={() => setTab('books')}
          >
            📜 精讀本 66 卷（已探索 {exploredSet.size}/66）
          </button>
        </div>

        {tab === 'characters' ? (
          <div className="codex-char-list">
            {CHARACTERS.map((char) => {
              const firstBook = BIBLE_BOOKS_BY_ID[char.bookIds[0]];
              return (
                <article
                  key={char.id}
                  className="codex-char-card"
                  style={{ backgroundColor: char.bgColor }}
                >
                  <CharacterAvatar characterId={char.id} size={64} />
                  <div className="codex-char-body">
                    <div className="codex-char-top">
                      <strong>
                        {char.name}・{char.title}
                      </strong>
                      <span className="mini-chip chip-cream">{char.chapterRef}</span>
                    </div>
                    <div className="codex-traits">
                      {char.traits.map((t) => (
                        <span key={t}>✦ {t}</span>
                      ))}
                    </div>
                    <p className="codex-spark">{char.storySpark}</p>
                    <a
                      href={getStudyBibleBookUrl(firstBook?.name)}
                      target="_blank"
                      rel="noreferrer"
                      className="jw-inline-link"
                    >
                      <BookOpen size={14} /> 前往 JW.ORG 精讀本《{firstBook?.name}》{' '}
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="codex-books-wrap">
            <div className="book-filter-row">
              <button
                type="button"
                className={`swap-chip ${bookFilter === 'all' ? 'is-selected' : ''}`}
                onClick={() => setBookFilter('all')}
              >
                全部 66 卷
              </button>
              <button
                type="button"
                className={`swap-chip ${bookFilter === 'hebrew' ? 'is-selected' : ''}`}
                onClick={() => setBookFilter('hebrew')}
              >
                希伯來語經卷（39）
              </button>
              <button
                type="button"
                className={`swap-chip ${bookFilter === 'greek' ? 'is-selected' : ''}`}
                onClick={() => setBookFilter('greek')}
              >
                希臘語經卷（27）
              </button>
              <a
                href={STUDY_BIBLE_INDEX_URL}
                target="_blank"
                rel="noreferrer"
                className="jw-inline-link"
              >
                開啟總覽頁 <ExternalLink size={12} />
              </a>
            </div>

            <div className="codex-books-grid">
              {visibleBooks.map((book) => {
                const seen = exploredSet.has(book.id);
                return (
                  <a
                    key={book.id}
                    href={getStudyBibleBookUrl(book.name)}
                    target="_blank"
                    rel="noreferrer"
                    className={`codex-book-tile ${seen ? 'is-explored' : ''}`}
                  >
                    <div className="cbt-top">
                      <strong>
                        {book.order}. {book.name}
                      </strong>
                      <span className="cbt-cat">{book.category}</span>
                    </div>
                    <p>{book.shortHint}</p>
                    {seen && <span className="explored-tag">✨ 遊戲中已探索</span>}
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
