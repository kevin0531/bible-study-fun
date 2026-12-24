import React, { useState } from 'react';
import { BookOpen, Check, Dices, ExternalLink, Sparkles, X } from 'lucide-react';
import { BIBLE_BOOKS_BY_ID, getStudyBibleBookUrl } from '../data/bibleBooks';
import { CHARACTERS, CHARACTERS_BY_ID, CharacterId } from '../data/characters';
import { partyAudio } from '../utils/audio';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterRosterModalProps {
  currentId: CharacterId;
  browseOnly?: boolean;
  onSelect: (id: CharacterId) => void;
  onClose: () => void;
}

const STAT_LABELS: Array<{ key: keyof (typeof CHARACTERS)[0]['stats']; label: string }> = [
  { key: 'speed', label: '速度衝刺' },
  { key: 'wisdom', label: '精讀智慧' },
  { key: 'guard', label: '守護穩健' },
  { key: 'comeback', label: '逆轉魅力' },
];

export const CharacterRosterModal: React.FC<CharacterRosterModalProps> = ({
  currentId,
  browseOnly = false,
  onSelect,
  onClose,
}) => {
  const [previewId, setPreviewId] = useState<CharacterId>(currentId);
  const char = CHARACTERS_BY_ID[previewId];
  const primaryBook = BIBLE_BOOKS_BY_ID[char.bookIds[0]];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="聖經人物選角面板">
      <div className="party-card modal-sheet roster-modal">
        <div className="modal-head">
          <div>
            <h2>{browseOnly ? '認識 10 位聖經人物' : '選擇你的聖經人物'}</h2>
            <p>
              {browseOnly
                ? '點選下方人物就能查看專屬技能、特色骰子與精讀本出處（開桌時再選擇扮演角色）'
                : '每位人物都有專屬特色骰子與零暴力趣味技能！'}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉視窗">
            <X size={20} />
          </button>
        </div>

        {/* 上半部：聖經人物詳細焦點展示 */}
        <div className="roster-spotlight" style={{ backgroundColor: char.bgColor }}>
          <div className="roster-spot-left">
            <CharacterAvatar characterId={char.id} size={96} />
            <div className="roster-spot-title">
              <span className="mini-chip" style={{ backgroundColor: char.color, color: '#FFF' }}>
                {char.roleTag}
              </span>
              <h3>
                {char.name} <small>{char.title}</small>
              </h3>
              <span className="roster-chapter">📖 {char.chapterRef}</span>
            </div>
          </div>

          <div className="roster-stats-grid">
            {STAT_LABELS.map((s) => (
              <div key={s.key} className="stat-row">
                <span>{s.label}</span>
                <div className="stat-pips" aria-label={`${s.label} ${char.stats[s.key]} 顆星`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`stat-pip ${n <= char.stats[s.key] ? 'is-filled' : ''}`}
                      style={n <= char.stats[s.key] ? { backgroundColor: char.color } : undefined}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="roster-ability-boxes">
            <div className="ability-box">
              <strong>
                <Sparkles size={15} /> 主動技能：{char.skill.name}
              </strong>
              <p>{char.skill.detailDesc}</p>
            </div>
            <div className="ability-box">
              <strong>
                <Dices size={15} /> 桌遊特色骰：{char.customDiceName}
              </strong>
              <div className="dice-chips">
                {char.customDice.map((f, idx) => (
                  <span key={idx} className="dice-mini-face">
                    {f.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="roster-traits-row">
            {char.traits.map((t) => (
              <span key={t} className="trait-pill">
                ✦ {t}
              </span>
            ))}
            <a
              href={getStudyBibleBookUrl(primaryBook?.name)}
              target="_blank"
              rel="noreferrer"
              className="jw-inline-link"
            >
              <BookOpen size={14} /> 查精讀本《{primaryBook?.name}》 <ExternalLink size={12} />
            </a>
          </div>
        </div>

        {/* 下半部：10 位聖經人物快速選擇格 */}
        <div className="roster-picker-grid" role="listbox" aria-label="10 位可選聖經人物">
          {CHARACTERS.map((c) => {
            const active = c.id === previewId;
            return (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={active}
                className={`roster-thumb ${active ? 'is-selected' : ''}`}
                style={active ? { borderColor: c.color, backgroundColor: c.bgColor } : undefined}
                onClick={() => {
                  partyAudio.playTap();
                  setPreviewId(c.id);
                }}
              >
                <CharacterAvatar characterId={c.id} size={50} />
                <strong>{c.name}</strong>
                <span>{c.roleTag}</span>
              </button>
            );
          })}
        </div>

        <div className="modal-footer-actions">
          {browseOnly ? (
            <button type="button" className="party-btn btn-green" onClick={onClose}>
              關閉人物介紹
            </button>
          ) : (
            <>
              <button type="button" className="party-btn btn-cream" onClick={onClose}>
                取消
              </button>
              <button
                type="button"
                className="party-btn btn-green"
                onClick={() => {
                  partyAudio.playMatch(3);
                  onSelect(previewId);
                  onClose();
                }}
              >
                <Check size={18} /> 就決定選「{char.name}」！
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
