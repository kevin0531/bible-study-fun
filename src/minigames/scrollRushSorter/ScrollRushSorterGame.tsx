import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { BIBLE_BOOKS, BibleTestament } from '../../data/bibleBooks';
import { SkillEffectType } from '../../data/characters';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

export const ScrollRushSorterGame: React.FC<MiniGameComponentProps> = ({
  seed,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const deck = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x6f19);
    return seededShuffle(BIBLE_BOOKS, rng);
  }, [seed]);

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(35);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [hintUntil, setHintUntil] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [feedback, setFeedback] = useState<string>(
    '往左滑（或按左鍵）分進希伯來語經卷，往右滑分進希臘語經卷！',
  );

  const scoreRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);

  const book = deck[index % deck.length];
  const now = Date.now();
  const showDirectionHint = now < hintUntil;
  const activeBuffLabel =
    now < doubleUntil
      ? '✨ 雙倍分類中'
      : showDirectionHint
        ? '💡 智慧指路中'
        : null;

  // Buff 到期後準時刷新 UI 提示狀態
  useEffect(() => {
    const nextExpiry = [doubleUntil, hintUntil]
      .filter((ts) => ts > Date.now())
      .sort((a, b) => a - b)[0];
    if (!nextExpiry) return;
    const t = window.setTimeout(() => {
      const nowTs = Date.now();
      if (doubleUntil && doubleUntil <= nowTs) setDoubleUntil(0);
      if (hintUntil && hintUntil <= nowTs) setHintUntil(0);
    }, Math.max(60, nextExpiry - Date.now() + 30));
    return () => window.clearTimeout(t);
  }, [doubleUntil, hintUntil]);

  const submitChoice = useCallback(
    (choice: BibleTestament) => {
      const isCorrect = book.testament === choice;
      if (isCorrect) {
        const nextCombo = combo + 1;
        const mult = Date.now() < doubleUntil ? 2 : 1;
        const earned = (75 + Math.min(75, nextCombo * 12)) * mult;
        const nextScore = scoreRef.current + earned;
        scoreRef.current = nextScore;

        setScore(nextScore);
        setCombo(nextCombo);
        setEnergy((e) => Math.min(100, e + 16));
        partyAudio.playMatch(nextCombo);

        setFeedback(
          `✅ 《${book.name}》屬於${book.testament === 'hebrew' ? '希伯來語經卷' : '希臘語經卷'}（${book.category}）+${earned} 分！`,
        );

        onProgress({
          score: nextScore,
          progress: Math.min(100, Math.round(((index + 1) / 22) * 100)),
          combo: nextCombo,
          booksExploredDelta: 1,
          exploredBookId: book.id,
        });
      } else {
        partyAudio.playOops();
        setCombo(0);
        setFeedback(
          `💡 《${book.name}》其實是第 ${book.order} 卷，屬於「${
            book.testament === 'hebrew' ? '希伯來語經卷' : '希臘語經卷'
          }・${book.category}」喔！`,
        );
      }

      setDragOffsetX(0);
      setIndex((i) => i + 1);
    },
    [book, combo, doubleUntil, index, onProgress],
  );

  // 桌機鍵盤左右方向鍵快捷分類（若正在聊天室或輸入框打字則自動略過）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        submitChoice('hebrew');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        submitChoice('greek');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitChoice]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    setDragOffsetX(Math.max(-120, Math.min(120, dx)));
  };

  const handlePointerUp = () => {
    if (dragStartXRef.current === null) return;
    dragStartXRef.current = null;
    if (dragOffsetX < -46) {
      submitChoice('hebrew');
    } else if (dragOffsetX > 46) {
      submitChoice('greek');
    } else {
      setDragOffsetX(0);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'reveal' || skillType === 'wisdom_hint' || skillType === 'eliminate') {
      onDismissDisruption();
      setHintUntil(Date.now() + 8000);
      setFeedback('💡 智慧明燈亮起！接下來 8 秒直接為你標示每卷書的正確歸類方向！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy' || skillType === 'combo_harvest') {
      setDoubleUntil(Date.now() + 8500);
      setFeedback('🐟 滿載漁網雙倍狂飆！接下來 8.5 秒每次分類積分 ×2！');
    } else {
      const boost = 100;
      scoreRef.current += boost;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.min(100, Math.round(((index + 1) / 22) * 100)),
        combo,
      });
      setFeedback(`✨ 角色趣味技發動！獲得 +${boost} 分並向領先對手送出趣味互動！`);
    }
  };

  return (
    <div className="minigame-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">第 {index + 1} 卷經書</span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">🔥 {combo} 連擊</span>
      </div>

      {/* 可左右滑動的精讀本卷目卡片 */}
      <div className="scroll-sorter-arena">
        <div
          className="scroll-book-card"
          style={{
            transform: `translateX(${dragOffsetX}px) rotate(${dragOffsetX * 0.08}deg)`,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <span className="scroll-category-badge">
            {showDirectionHint
              ? `💡 提示：${book.testament === 'hebrew' ? '← 希伯來語經卷' : '希臘語經卷 →'}`
              : '精讀本聖經 66 卷'}
          </span>
          <h3 className="scroll-book-name">《{book.name}》</h3>
          <p className="scroll-book-hint">{book.shortHint}</p>
          <span className="scroll-swipe-cue">👆 左右拖曳卡片或點擊下方按鈕分類</span>
        </div>
      </div>

      <div className="sorter-btn-row">
        <button
          type="button"
          className={`party-btn btn-amber sorter-choice-btn ${
            showDirectionHint && book.testament === 'hebrew' ? 'skill-pulse' : ''
          }`}
          onClick={() => submitChoice('hebrew')}
        >
          <span>⬅️ 希伯來語經卷</span>
          <small>創世記 ～ 瑪拉基書（39 卷）</small>
        </button>

        <button
          type="button"
          className={`party-btn btn-teal sorter-choice-btn ${
            showDirectionHint && book.testament === 'greek' ? 'skill-pulse' : ''
          }`}
          onClick={() => submitChoice('greek')}
        >
          <span>希臘語經卷 ➡️</span>
          <small>馬太福音 ～ 啟示錄（27 卷）</small>
        </button>
      </div>

      <div className="study-nugget-bar" role="status" aria-live="polite">
        {feedback}
      </div>

      <SkillBar
        characterId={myPlayer.characterId}
        energy={energy}
        shieldCharges={myPlayer.shieldCharges}
        activeBuffLabel={activeBuffLabel}
        onCast={handleCastSkill}
      />
    </div>
  );
};
