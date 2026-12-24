import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { BIBLE_BOOKS_BY_ID } from '../../data/bibleBooks';
import { SkillEffectType } from '../../data/characters';
import { CLUE_RALLY_QUESTIONS, ClueRallyQuestion } from '../../data/traitQuestions';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const TOTAL_RACE_QUESTIONS = 5;

export const ClueKartRallyGame: React.FC<MiniGameComponentProps> = ({
  seed,
  myPlayer,
  players,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const questions = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x3b71);
    return seededShuffle(CLUE_RALLY_QUESTIONS, rng).slice(0, TOTAL_RACE_QUESTIONS);
  }, [seed]);

  const [qIdx, setQIdx] = useState(0);
  const [clueStage, setClueStage] = useState(1); // 1, 2, 3
  const [optionsOrder, setOptionsOrder] = useState<string[]>([]);
  const [eliminatedOpts, setEliminatedOpts] = useState<string[]>([]);
  const [categoryHintVisible, setCategoryHintVisible] = useState(false);
  const [forceFullReward, setForceFullReward] = useState(false);
  const [doubleNext, setDoubleNext] = useState(false);
  const [pauseClueTimerUntil, setPauseClueTimerUntil] = useState(0);

  const [slipUntil, setSlipUntil] = useState(0);
  const [feedback, setFeedback] = useState<{ tone: 'good' | 'oops' | 'info'; text: string }>({
    tone: 'info',
    text: '越早猜中衝刺越快！第 1 條線索答對直接衝刺 3 格！',
  });
  const [lockedForNext, setLockedForNext] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(35);
  const [answeredCount, setAnsweredCount] = useState(0);

  const scoreRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const currentQ: ClueRallyQuestion = questions[qIdx] ?? questions[0];

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // 每題初始化選項洗牌與線索階段
  useEffect(() => {
    const rng = createSeededRng(seed + qIdx * 313);
    setOptionsOrder(seededShuffle(currentQ.options, rng));
    setClueStage(1);
    setEliminatedOpts([]);
    setCategoryHintVisible(false);
    setForceFullReward(false);
    setLockedForNext(false);
  }, [currentQ, qIdx, seed]);

  // 每 3.6 秒自動剝開下一層線索
  useEffect(() => {
    if (lockedForNext || clueStage >= 3) return;
    const timer = window.setInterval(() => {
      if (Date.now() < pauseClueTimerUntil) return;
      setClueStage((s) => Math.min(3, s + 1));
    }, 3600);
    return () => window.clearInterval(timer);
  }, [clueStage, lockedForNext, pauseClueTimerUntil]);

  // 收到約拿海霧泡泡干擾時，輕柔洗牌 4 個按鈕位置
  useEffect(() => {
    if (
      incomingDisruption &&
      !incomingDisruption.blockedByShield &&
      incomingDisruption.kind === 'bubble_shuffle'
    ) {
      setOptionsOrder((prev) => [...prev].sort(() => Math.random() - 0.5));
    }
  }, [incomingDisruption]);

  const isSlipping = Date.now() < slipUntil;

  // 定時刷新滑倒狀態解除
  useEffect(() => {
    if (!isSlipping) return;
    const delay = Math.max(80, slipUntil - Date.now() + 20);
    const t = window.setTimeout(() => setSlipUntil(0), delay);
    return () => window.clearTimeout(t);
  }, [isSlipping, slipUntil]);

  const handleChooseOption = (choice: string) => {
    if (lockedForNext || Date.now() < slipUntil) return;

    if (choice === currentQ.answer) {
      const effectiveStage = forceFullReward ? 1 : clueStage;
      const stagePts = effectiveStage === 1 ? 300 : effectiveStage === 2 ? 210 : 130;
      const nextCombo = combo + 1;
      const earned = (stagePts + nextCombo * 20) * (doubleNext ? 2 : 1);
      const nextScore = scoreRef.current + earned;
      scoreRef.current = nextScore;

      setScore(nextScore);
      setCombo(nextCombo);
      setAnsweredCount((c) => c + 1);
      setDoubleNext(false);
      setEnergy((e) => Math.min(100, e + 34));
      setLockedForNext(true);
      partyAudio.playMatch(nextCombo);

      const bookName = BIBLE_BOOKS_BY_ID[currentQ.bookId]?.name ?? '';
      setFeedback({
        tone: 'good',
        text: `🏁 極速衝刺！正解是「${currentQ.answer}」（《${bookName}》）+${earned} 分！${currentQ.funFact}`,
      });

      const finished = qIdx + 1 >= TOTAL_RACE_QUESTIONS;
      onProgress({
        score: nextScore,
        progress: Math.round(((qIdx + 1) / TOTAL_RACE_QUESTIONS) * 100),
        combo: nextCombo,
        booksExploredDelta: 1,
        exploredBookId: currentQ.bookId,
        finished,
      });

      if (!finished) {
        const tid = window.setTimeout(() => {
          setQIdx((i) => i + 1);
          setFeedback({
            tone: 'info',
            text: '下一題起跑！仔細讀第 1 條神秘線索，搶先衝刺！',
          });
        }, 1500);
        timersRef.current.push(tid);
      }
    } else {
      partyAudio.playOops();
      setCombo(0);
      setSlipUntil(Date.now() + 1400);
      setEliminatedOpts((prev) => Array.from(new Set([...prev, choice])));
      setFeedback({
        tone: 'oops',
        text: `🍌 踩到香蕉皮打滑 1.4 秒！不是「${choice}」，看看下一條線索再衝！`,
      });
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || lockedForNext) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate') {
      onDismissDisruption();
      const wrongs = optionsOrder
        .filter((o) => o !== currentQ.answer && !eliminatedOpts.includes(o))
        .slice(0, 2);
      setEliminatedOpts((prev) => Array.from(new Set([...prev, ...wrongs])));
      setFeedback({ tone: 'good', text: '🌊 分開紅海！已把 2 個錯誤選項推開並清除畫面干擾！' });
    } else if (skillType === 'reveal') {
      setClueStage(3);
      setForceFullReward(true);
      setFeedback({
        tone: 'good',
        text: '🔍 洞察異象！直接揭曉全部 3 條線索，答對仍保留 300 分滿額衝刺！',
      });
    } else if (skillType === 'wisdom_hint') {
      setCategoryHintVisible(true);
      setFeedback({
        tone: 'good',
        text: `💡 智慧明燈：此人物出自「${currentQ.categoryHint}」！`,
      });
    } else if (skillType === 'slow_time') {
      setPauseClueTimerUntil(Date.now() + 4500);
      setFeedback({
        tone: 'good',
        text: '🎵 溫柔豎琴！線索倒數暫緩 4.5 秒，同時送出音符給領先對手！',
      });
    } else if (skillType === 'double_score' || skillType === 'net_frenzy' || skillType === 'combo_harvest') {
      setDoubleNext(true);
      setFeedback({ tone: 'good', text: '✨ 黃金加倍啟動！本題猜中得分直接 ×2！' });
    } else {
      const boost = 90;
      scoreRef.current += boost;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.round((qIdx / TOTAL_RACE_QUESTIONS) * 100),
        combo,
      });
      setFeedback({ tone: 'good', text: `✨ 角色技能衝刺！直接獲得 +${boost} 加速星光分！` });
    }
  };

  return (
    <div className="minigame-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      {/* 瑪利歐賽車風即時衝刺賽道 */}
      <div className="kart-track-card" aria-label="聖經角色即時競速賽道">
        <div className="kart-track-header">
          <span>🏁 第 {qIdx + 1}/{TOTAL_RACE_QUESTIONS} 題競速</span>
          <span>⭐ {score} 分</span>
        </div>
        <div className="kart-lanes">
          {players.slice(0, 6).map((p) => {
            const pct =
              p.id === myPlayer.id
                ? Math.round((answeredCount / TOTAL_RACE_QUESTIONS) * 100)
                : p.roundProgress;
            return (
              <div key={p.id} className={`kart-lane ${p.id === myPlayer.id ? 'is-me' : ''}`}>
                <span className="kart-lane-name">{p.name}</span>
                <div className="kart-lane-rail">
                  <div
                    className="kart-racer-marker"
                    style={{ left: `${Math.min(92, Math.max(4, pct))}%` }}
                  >
                    <CharacterAvatar characterId={p.characterId} size={30} />
                  </div>
                  <span className="kart-flag">🏆</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 剝洋蔥線索卡 */}
      <div className="clue-stack-card">
        <div className="clue-stage-badges">
          <span className={`stage-tag ${clueStage >= 1 ? 'is-active' : ''}`}>線索 1（300 分）</span>
          <span className={`stage-tag ${clueStage >= 2 ? 'is-active' : ''}`}>線索 2（210 分）</span>
          <span className={`stage-tag ${clueStage >= 3 ? 'is-active' : ''}`}>線索 3（130 分）</span>
          {categoryHintVisible && (
            <span className="stage-tag tag-wisdom">💡 {currentQ.categoryHint}</span>
          )}
        </div>

        <ol className="clue-list">
          {currentQ.clues.slice(0, clueStage).map((clue, idx) => (
            <li key={idx} className="clue-item">
              <span className="clue-num">{idx + 1}</span>
              <span>{clue}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* 4 個搶答選項 */}
      <div className={`rally-options-grid ${isSlipping ? 'is-slipping' : ''}`}>
        {optionsOrder.map((opt) => {
          const isRemoved = eliminatedOpts.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              disabled={isRemoved || lockedForNext || isSlipping}
              className={`rally-opt-btn ${isRemoved ? 'is-eliminated' : ''}`}
              onClick={() => handleChooseOption(opt)}
            >
              {opt}
            </button>
          );
        })}
      </div>

      <div className={`study-nugget-bar tone-${feedback.tone}`} role="status" aria-live="polite">
        {feedback.text}
      </div>

      <SkillBar
        characterId={myPlayer.characterId}
        energy={energy}
        shieldCharges={myPlayer.shieldCharges}
        activeBuffLabel={doubleNext ? '✨ 本題 ×2' : forceFullReward ? '🔍 滿額洞察' : null}
        onCast={handleCastSkill}
      />
    </div>
  );
};
