import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Dices, Sparkles, UserRound, X } from 'lucide-react';
import { CHARACTERS, CHARACTERS_BY_ID, CharacterId } from '../data/characters';
import { partyAudio } from '../utils/audio';
import { CharacterAvatar } from './CharacterAvatar';

export interface MultiplayerSetupIntent {
  action: 'solo' | 'create' | 'join';
  mode?: 'board' | 'freeplay';
  gameId?: string;
  roomCode?: string;
  headingLabel: string;
}

interface MultiplayerSetupModalProps {
  intent: MultiplayerSetupIntent;
  initialCharacterId: CharacterId;
  initialNickname: string;
  onConfirm: (payload: { characterId: CharacterId; nickname: string }) => void;
  onClose: () => void;
}

const DEFAULT_PLACEHOLDER_NAMES = new Set(['星光旅人', '房主旅人', '']);

/**
 * 多人考查班開房／掃碼進房兩步驟報到精靈：
 * 步驟 1：先挑選想扮演的聖經人物
 * 步驟 2：確認所選聖經人物後，再自行輸入個人暱稱
 */
export const MultiplayerSetupModal: React.FC<MultiplayerSetupModalProps> = ({
  intent,
  initialCharacterId,
  initialNickname,
  onConfirm,
  onClose,
}) => {
  const [step, setStep] = useState<'character' | 'nickname'>('character');
  const [selectedCharId, setSelectedCharId] = useState<CharacterId>(initialCharacterId);
  const [nickname, setNickname] = useState<string>(() =>
    DEFAULT_PLACEHOLDER_NAMES.has(initialNickname.trim()) ? '' : initialNickname.trim(),
  );
  const [nameError, setNameError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const char = CHARACTERS_BY_ID[selectedCharId];

  useEffect(() => {
    if (step === 'nickname') {
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [step]);

  const handleGoToNickname = () => {
    partyAudio.playMatch(2);
    setStep('nickname');
  };

  const handleSubmitNickname = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
    if (!trimmed) {
      partyAudio.playOops();
      setNameError('請先寫上你的名字，讓房間裡的夥伴認出你喔！');
      inputRef.current?.focus();
      return;
    }
    partyAudio.playStarFanfare();
    onConfirm({ characterId: selectedCharId, nickname: trimmed.slice(0, 14) });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="多人考查班報到：先挑選聖經人物再輸入暱稱"
    >
      <div className="party-card modal-sheet setup-wizard-modal">
        <div className="modal-head">
          <div>
            <span className="mini-chip chip-teal">{intent.headingLabel}</span>
            <h2 className="wizard-title">
              {step === 'character'
                ? '步驟 1／2：選一位聖經人物'
                : '步驟 2／2：寫上你的名字'}
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉報到視窗">
            <X size={20} />
          </button>
        </div>

        {/* 步驟進度條 */}
        <div className="wizard-stepper" aria-hidden="true">
          <div className={`wizard-step-pill ${step === 'character' ? 'is-current' : 'is-done'}`}>
            <span>{step === 'nickname' ? '✓' : '1'}</span> 挑選聖經人物
          </div>
          <div className="wizard-step-line" />
          <div className={`wizard-step-pill ${step === 'nickname' ? 'is-current' : ''}`}>
            <span>2</span> 輸入名字開玩
          </div>
        </div>

        {step === 'character' ? (
          <>
            {/* 所選聖經人物焦點預覽 */}
            <div className="roster-spotlight" style={{ backgroundColor: char.bgColor }}>
              <div className="roster-spot-left">
                <CharacterAvatar characterId={char.id} size={86} />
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

              <div className="roster-ability-boxes">
                <div className="ability-box">
                  <strong>
                    <Sparkles size={15} /> 主動技能：{char.skill.name}
                  </strong>
                  <p>{char.skill.shortDesc}</p>
                </div>
                <div className="ability-box">
                  <strong>
                    <Dices size={15} /> 特色骰：{char.customDiceName}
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
            </div>

            {/* 10 位聖經人物點選格 */}
            <div className="roster-picker-grid" role="listbox" aria-label="選擇聖經人物">
              {CHARACTERS.map((c) => {
                const active = c.id === selectedCharId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`roster-thumb ${active ? 'is-selected' : ''}`}
                    style={
                      active ? { borderColor: c.color, backgroundColor: c.bgColor } : undefined
                    }
                    onClick={() => {
                      partyAudio.playTap();
                      setSelectedCharId(c.id);
                    }}
                  >
                    <CharacterAvatar characterId={c.id} size={48} />
                    <strong>{c.name}</strong>
                    <span>{c.roleTag}</span>
                  </button>
                );
              })}
            </div>

            <div className="modal-footer-actions">
              <button type="button" className="party-btn btn-cream" onClick={onClose}>
                取消
              </button>
              <button
                type="button"
                className="party-btn btn-green btn-lg"
                onClick={handleGoToNickname}
              >
                選「{char.name}」，下一步 <ArrowRight size={18} />
              </button>
            </div>
          </>
        ) : (
          <form className="nickname-step-form" onSubmit={handleSubmitNickname}>
            {/* 已選聖經人物確認卡 */}
            <div className="selected-char-banner" style={{ backgroundColor: char.bgColor }}>
              <CharacterAvatar characterId={char.id} size={76} />
              <div className="scb-info">
                <span className="mini-chip" style={{ backgroundColor: char.color, color: '#FFF' }}>
                  已挑選聖經人物
                </span>
                <h3>
                  {char.name}・{char.title}
                </h3>
                <p>⚡ 技能：{char.skill.name}（{char.skill.shortDesc}）</p>
              </div>
              <button
                type="button"
                className="party-btn btn-cream btn-sm"
                onClick={() => {
                  partyAudio.playTap();
                  setNameError(null);
                  setStep('character');
                }}
              >
                <ArrowLeft size={15} /> 重選人物
              </button>
            </div>

            {/* 自行輸入暱稱區 */}
            <div className="nickname-field-box">
              <label htmlFor="multiplayer-nickname-input" className="nickname-label">
                <UserRound size={18} /> 請輸入你的名字或暱稱
              </label>
              <p className="nickname-helper">
                最多 14 字，會顯示在房間名單、棋盤與排行榜上。
              </p>

              <div className="nickname-input-wrap">
                <input
                  ref={inputRef}
                  id="multiplayer-nickname-input"
                  type="text"
                  className={`name-input nickname-lg-input ${nameError ? 'has-error' : ''}`}
                  value={nickname}
                  maxLength={14}
                  autoComplete="nickname"
                  placeholder="例如：小凱、雅文、阿明…"
                  onChange={(e) => {
                    setNickname(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                />
                {nickname && (
                  <button
                    type="button"
                    className="nickname-clear-btn"
                    aria-label="清空暱稱"
                    onClick={() => {
                      setNickname('');
                      inputRef.current?.focus();
                    }}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="nickname-meta-row">
                {nameError ? (
                  <span className="nickname-error-text" role="alert">
                    {nameError}
                  </span>
                ) : (
                  <span className="nickname-tip">你也可以隨時在房間大廳更換聖經人物喔！</span>
                )}
                <span className="nickname-counter">{nickname.trim().length} / 14</span>
              </div>
            </div>

            <div className="modal-footer-actions">
              <button
                type="button"
                className="party-btn btn-cream"
                onClick={() => {
                  setNameError(null);
                  setStep('character');
                }}
              >
                <ArrowLeft size={16} /> 上一步
              </button>
              <button type="submit" className="party-btn btn-green btn-lg">
                <Check size={20} />{' '}
                {intent.action === 'solo'
                  ? intent.mode === 'board'
                    ? '開始聖光旅途桌遊！'
                    : '開始單人練習！'
                  : intent.action === 'create'
                    ? '建立多人房間！'
                    : `加入房間 ${intent.roomCode ?? ''}！`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
