import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { BIBLE_BOOKS_BY_ID } from '../../data/bibleBooks';
import { SkillEffectType } from '../../data/characters';
import { TIMELINE_EVENTS, TimelineEvent } from '../../data/traitQuestions';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const TOTAL_ROUNDS = 4;
const CARDS_PER_ROUND = 4;

export const TimelineExpressGame: React.FC<MiniGameComponentProps> = ({
  seed,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const rounds = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x44ab);
    const out: TimelineEvent[][] = [];
    for (let r = 0; r < TOTAL_ROUNDS; r++) {
      const picked = seededShuffle(TIMELINE_EVENTS, rng).slice(0, CARDS_PER_ROUND);
      out.push(picked);
    }
    return out;
  }, [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [showEras, setShowEras] = useState(false);
  const [doubleNext, setDoubleNext] = useState(false);
  const [roundResolved, setRoundResolved] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [feedback, setFeedback] = useState<string>(
    '請依歷史發生的先後順序，從「最早發生 (1)」點選到「最晚發生 (4)」！',
  );

  const scoreRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const cards = rounds[roundIdx] ?? rounds[0];

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);
  const sortedAnswerIds = useMemo(
    () => [...cards].sort((a, b) => a.eraOrder - b.eraOrder).map((c) => c.id),
    [cards],
  );

  const toggleCard = (id: string) => {
    if (roundResolved) return;
    partyAudio.playTap();
    setSelectedOrder((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= CARDS_PER_ROUND) return prev;
      return [...prev, id];
    });
  };

  const handleSubmitOrder = () => {
    if (roundResolved || selectedOrder.length < CARDS_PER_ROUND) return;

    let correctSlots = 0;
    for (let i = 0; i < CARDS_PER_ROUND; i++) {
      if (selectedOrder[i] === sortedAnswerIds[i]) correctSlots++;
    }

    const perfect = correctSlots === CARDS_PER_ROUND;
    const basePts = perfect ? 280 : correctSlots * 55;
    const nextCombo = perfect ? combo + 1 : 0;
    const earned = (basePts + nextCombo * 25) * (doubleNext ? 2 : 1);
    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;

    setScore(nextScore);
    setCombo(nextCombo);
    setDoubleNext(false);
    setRoundResolved(true);
    setShowEras(true);
    setEnergy((e) => Math.min(100, e + (perfect ? 38 : 22)));

    if (perfect) {
      partyAudio.playStarFanfare();
      setFeedback(`🌟 完美排序！4 個聖經歷史事件全部排對，獲得 +${earned} 分！`);
    } else {
      partyAudio.playOops();
      setFeedback(
        `📖 排對 ${correctSlots}/4 個位置（+${earned} 分），看看卡片上顯示的精讀本歷史時期！`,
      );
    }

    const finished = roundIdx + 1 >= TOTAL_ROUNDS;
    onProgress({
      score: nextScore,
      progress: Math.round(((roundIdx + 1) / TOTAL_ROUNDS) * 100),
      combo: nextCombo,
      booksExploredDelta: 2,
      exploredBookId: cards[0]?.bookId,
      finished,
    });

    if (!finished) {
      const tid = window.setTimeout(() => {
        setRoundIdx((r) => r + 1);
        setSelectedOrder([]);
        setShowEras(false);
        setRoundResolved(false);
        setFeedback('下一組聖經歷史事件卡登場！從最古老到較晚期依序點擊～');
      }, 2000);
      timersRef.current.push(tid);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || roundResolved) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      setShowEras(true);
      setFeedback('🔍 洞察異象！已顯示所有事件卡的精讀本歷史時期標籤！');
    } else if (skillType === 'eliminate') {
      onDismissDisruption();
      const firstId = sortedAnswerIds[0];
      const secondId = sortedAnswerIds[1];
      setSelectedOrder([firstId, secondId]);
      setFeedback('🌊 分開紅海！已自動幫你排好前 2 個最早發生的事件！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy' || skillType === 'combo_harvest') {
      setDoubleNext(true);
      setFeedback('✨ 黃金時刻！本題送出排序得分直接 ×2！');
    } else {
      const boost = 85;
      scoreRef.current += boost;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.round((roundIdx / TOTAL_ROUNDS) * 100),
        combo,
      });
      setFeedback(`✨ 發動角色技能！獲得 +${boost} 分並向對手送出趣味互動！`);
    }
  };

  return (
    <div className="minigame-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          時光排序 第 {roundIdx + 1}/{TOTAL_ROUNDS} 題
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">已排 {selectedOrder.length}/{CARDS_PER_ROUND}</span>
      </div>

      <div className="timeline-list" aria-label="聖經歷史事件排序卡">
        {cards.map((ev) => {
          const pickedPos = selectedOrder.indexOf(ev.id);
          const correctPos = sortedAnswerIds.indexOf(ev.id);
          const bookName = BIBLE_BOOKS_BY_ID[ev.bookId]?.name ?? '';
          return (
            <button
              key={ev.id}
              type="button"
              disabled={roundResolved}
              className={`timeline-card ${pickedPos >= 0 ? 'is-picked' : ''} ${
                roundResolved
                  ? pickedPos === correctPos
                    ? 'is-correct'
                    : 'is-review'
                  : ''
              }`}
              onClick={() => toggleCard(ev.id)}
            >
              <div className="timeline-badge-slot">
                {roundResolved ? (
                  <span className="order-circle order-answer">{correctPos + 1}</span>
                ) : pickedPos >= 0 ? (
                  <span className="order-circle">{pickedPos + 1}</span>
                ) : (
                  <span className="order-circle order-empty">?</span>
                )}
              </div>
              <div className="timeline-card-body">
                <div className="timeline-card-top">
                  <span>
                    {ev.icon} <strong>{ev.person}</strong>
                  </span>
                  <span className="mini-chip chip-cream">《{bookName}》</span>
                </div>
                <p>{ev.title}</p>
                {showEras && <span className="era-reveal-tag">⏳ {ev.eraLabel}</span>}
              </div>
            </button>
          );
        })}
      </div>

      <div className="timeline-actions">
        <button
          type="button"
          className="party-btn btn-cream"
          disabled={roundResolved || selectedOrder.length === 0}
          onClick={() => setSelectedOrder([])}
        >
          重選順序
        </button>
        <button
          type="button"
          className="party-btn btn-green"
          disabled={roundResolved || selectedOrder.length < CARDS_PER_ROUND}
          onClick={handleSubmitOrder}
        >
          鎖定時間軸！
        </button>
      </div>

      <div className="study-nugget-bar" role="status" aria-live="polite">
        {feedback}
      </div>

      <SkillBar
        characterId={myPlayer.characterId}
        energy={energy}
        shieldCharges={myPlayer.shieldCharges}
        activeBuffLabel={doubleNext ? '✨ 本題 ×2' : showEras ? '⏳ 時期顯現' : null}
        onCast={handleCastSkill}
      />
    </div>
  );
};
