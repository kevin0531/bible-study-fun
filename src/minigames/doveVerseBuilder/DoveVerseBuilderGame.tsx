import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { SkillEffectType } from '../../data/characters';
import { DOVE_VERSES, DoveVerseItem } from '../../data/extraMiniGamesData';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const TOTAL_ROUNDS = 5;

interface PreparedVerseRound {
  verse: DoveVerseItem;
  shuffledIndices: number[]; // 打散後的 0..3 片段索引
}

function buildVerseRounds(seed: number): PreparedVerseRound[] {
  const rng = createSeededRng(seed ^ 0x71c3);
  const picked = seededShuffle(DOVE_VERSES, rng).slice(0, TOTAL_ROUNDS);
  return picked.map((verse) => {
    const idx = seededShuffle([0, 1, 2, 3], rng);
    // 避免原本就已經排好 0,1,2,3
    if (idx.every((v, i) => v === i)) {
      [idx[0], idx[2]] = [idx[2], idx[0]];
    }
    return { verse, shuffledIndices: idx };
  });
}

export const DoveVerseBuilderGame: React.FC<MiniGameComponentProps> = ({
  seed,
  remainingSec,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const rounds = useMemo(() => buildVerseRounds(seed), [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [placedCount, setPlacedCount] = useState(0); // 已拼好 0..4 段
  const [wrongSegIdx, setWrongSegIdx] = useState<number | null>(null);
  const [showOrderHint, setShowOrderHint] = useState(false);
  const [doveFlying, setDoveFlying] = useState(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [lockInput, setLockInput] = useState(false);
  const [finished, setFinished] = useState(false);
  const [banner, setBanner] = useState('🕊️ 依序點選下方字卡，拼出完整的聖經鼓勵金句，讓白鴿送給夥伴！');

  const scoreRef = useRef(0);
  const remainingSecRef = useRef(remainingSec);
  remainingSecRef.current = remainingSec;
  const timersRef = useRef<number[]>([]);

  const schedule = (fn: () => void, ms: number) => {
    const tid = window.setTimeout(fn, ms);
    timersRef.current.push(tid);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    const nextExpiry = [doubleUntil, harvestUntil]
      .filter((ts) => ts > Date.now())
      .sort((a, b) => a - b)[0];
    if (!nextExpiry) return;
    const t = window.setTimeout(() => {
      const nowTs = Date.now();
      if (doubleUntil && doubleUntil <= nowTs) setDoubleUntil(0);
      if (harvestUntil && harvestUntil <= nowTs) setHarvestUntil(0);
    }, Math.max(60, nextExpiry - Date.now() + 30));
    return () => window.clearTimeout(t);
  }, [doubleUntil, harvestUntil]);

  const current = rounds[roundIdx] ?? rounds[0];
  const now = Date.now();
  const activeBuffLabel = showOrderHint
    ? '🔢 序號提示中'
    : doubleUntil > now
      ? '✨ 金句 ×2'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : null;

  const advancePlaced = (stepsToPlace: number, customMsg?: string) => {
    const nextPlaced = Math.min(4, placedCount + stepsToPlace);
    const completedVerse = nextPlaced >= 4;
    const isAllDone = completedVerse && roundIdx + 1 >= TOTAL_ROUNDS;

    const nextCombo = combo + stepsToPlace;
    const isDouble = Date.now() < doubleUntil;
    const isHarvest = Date.now() < harvestUntil;
    const base =
      stepsToPlace * 55 +
      (completedVerse ? 130 : 0) +
      Math.min(70, nextCombo * 10) +
      (isHarvest ? 25 : 0);
    const speedBonus = isAllDone
      ? Math.min(300, Math.max(0, remainingSecRef.current) * 7)
      : 0;
    const earned = Math.round(base * (isDouble ? 2 : 1)) + speedBonus;
    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;

    setScore(nextScore);
    setCombo(nextCombo);
    setPlacedCount(nextPlaced);
    setEnergy((e) => Math.min(100, e + stepsToPlace * 14));

    if (completedVerse) {
      setDoveFlying(true);
      if (isAllDone) {
        setFinished(true);
        partyAudio.playStarFanfare();
        setBanner(
          `🕊️ 5 封鼓勵金句全數送達！速度加碼 +${speedBonus} 分，總計 ${nextScore} 分！`,
        );
      } else {
        partyAudio.playStarFanfare();
        setBanner(
          `🕊️ 飛鴿起飛送出《${current.verse.ref}》！${current.verse.note}（+${earned} 分）`,
        );
      }
    } else {
      partyAudio.playMatch(nextCombo);
      setBanner(customMsg ?? `✅ 拼上第 ${nextPlaced}/4 段金句！（+${earned} 分）`);
    }

    const totalDoneSegments = roundIdx * 4 + nextPlaced;
    onProgress({
      score: nextScore,
      progress: Math.round((totalDoneSegments / (TOTAL_ROUNDS * 4)) * 100),
      combo: nextCombo,
      booksExploredDelta: completedVerse ? 1 : 0,
      exploredBookId: completedVerse ? current.verse.bookId : undefined,
      finished: isAllDone,
    });

    if (completedVerse && !isAllDone) {
      setLockInput(true);
      schedule(() => {
        setRoundIdx((i) => i + 1);
        setPlacedCount(0);
        setWrongSegIdx(null);
        setShowOrderHint(false);
        setDoveFlying(false);
        setLockInput(false);
      }, 1150);
    }
  };

  const handleTapSegment = (segIdx: number) => {
    if (finished || lockInput) return;
    if (segIdx < placedCount) return;

    if (segIdx === placedCount) {
      advancePlaced(1);
    } else {
      partyAudio.playOops();
      setWrongSegIdx(segIdx);
      if (Date.now() >= harvestUntil) {
        setCombo(0);
      }
      setBanner('🕊️ 這一段要放在後面喔！再念念看下一句應該接哪一段～');
      schedule(() => setWrongSegIdx(null), 380);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || finished || lockInput) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate') {
      onDismissDisruption();
      advancePlaced(2, '🌊 分開紅海！直接幫你接好接下來 2 段金句並清除干擾！');
    } else if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      setShowOrderHint(true);
      setBanner('💡 智慧明燈！已標示出每張金句字卡的順序編號（1～4）！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 黃金書卷啟動！接下來 8.5 秒拼金句分數直接 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗保護！拼句多加分，點錯也不斷連擊！');
    } else {
      advancePlaced(1, '🕊️ 飛鴿加速傳書！自動接好下一段金句並送上額外星光！');
    }
  };

  return (
    <div className="minigame-stage dove-verse-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          🕊️ 第 {Math.min(TOTAL_ROUNDS, roundIdx + 1)}/{TOTAL_ROUNDS} 封金句
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">🔥 {combo} 連擊</span>
      </div>

      {/* 書信捲軸拼句區 */}
      <div className={`verse-scroll-card ${doveFlying ? 'is-delivered' : ''}`}>
        <div className="verse-scroll-head">
          <span className="mini-chip chip-gold">📖 {current.verse.ref}</span>
          <span className="mini-chip chip-teal">主題：{current.verse.theme}</span>
          <span className="verse-dove-icon" aria-hidden="true">
            {doveFlying ? '🕊️✨' : '📜'}
          </span>
        </div>

        <div className="verse-slots-row" aria-label="已拼出的聖經金句">
          {current.verse.segments.map((text, idx) => {
            const filled = idx < placedCount;
            return (
              <span
                key={idx}
                className={`verse-slot-pill ${filled ? 'is-filled' : 'is-empty'}`}
              >
                {filled ? text : `第 ${idx + 1} 段`}
              </span>
            );
          })}
        </div>
      </div>

      {/* 打散的 4 張金句字卡 */}
      <div className="verse-choices-grid" aria-label="點擊字卡依序拼句">
        {current.shuffledIndices.map((segIdx) => {
          const isUsed = segIdx < placedCount;
          const isWrong = wrongSegIdx === segIdx;
          const isNextHint = showOrderHint && segIdx === placedCount;
          return (
            <button
              key={`${current.verse.id}-${segIdx}`}
              type="button"
              disabled={isUsed || lockInput || finished}
              className={`verse-tile-btn ${isUsed ? 'is-used' : ''} ${
                isWrong ? 'is-wrong' : ''
              } ${isNextHint ? 'is-hinted' : ''}`}
              onClick={() => handleTapSegment(segIdx)}
            >
              {showOrderHint && !isUsed && (
                <span className="verse-order-chip">{segIdx + 1}</span>
              )}
              <span>{current.verse.segments[segIdx]}</span>
            </button>
          );
        })}
      </div>

      {finished && (
        <div className="party-card ark-complete-card" role="status">
          <div className="ark-complete-emoji">🕊️📜✨</div>
          <h3>5 封鼓勵金句全數送達！</h3>
          <p>白鴿已將滿滿的溫暖祝福送出（共 {score} 分），等待本局結算中…</p>
        </div>
      )}

      <div className="study-nugget-bar" role="status" aria-live="polite">
        {banner}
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
