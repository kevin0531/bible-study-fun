import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { SkillEffectType } from '../../data/characters';
import { BIBLE_FAMILY_BONDS, BibleFamilyBond } from '../../data/extraMiniGamesData';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const TOTAL_BONDS = 8;

interface PreparedBondRound {
  bond: BibleFamilyBond;
  options: { name: string; icon: string; isCorrect: boolean }[];
}

function buildFamilyRounds(seed: number): PreparedBondRound[] {
  const rng = createSeededRng(seed ^ 0x49d2);
  const picked = seededShuffle(BIBLE_FAMILY_BONDS, rng).slice(0, TOTAL_BONDS);

  return picked.map((bond) => {
    const others = seededShuffle(
      BIBLE_FAMILY_BONDS.filter((b) => b.id !== bond.id && b.personB !== bond.personB),
      rng,
    ).slice(0, 3);
    const options = seededShuffle(
      [
        { name: bond.personB, icon: bond.iconB, isCorrect: true },
        ...others.map((o) => ({ name: o.personB, icon: o.iconB, isCorrect: false })),
      ],
      rng,
    );
    return { bond, options };
  });
}

export const BibleFamilyLinksGame: React.FC<MiniGameComponentProps> = ({
  seed,
  remainingSec,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const rounds = useMemo(() => buildFamilyRounds(seed), [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [eliminatedNames, setEliminatedNames] = useState<string[]>([]);
  const [hintCorrect, setHintCorrect] = useState(false);
  const [resolvedCorrect, setResolvedCorrect] = useState(false);
  const [wrongName, setWrongName] = useState<string | null>(null);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [finished, setFinished] = useState(false);
  const [banner, setBanner] = useState(
    '🌳 看看左邊的聖經人物與溫馨關係提示，選出右邊對應的家人或摯友點亮家族樹！',
  );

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
  const activeBuffLabel = hintCorrect
    ? '💡 親情明燈'
    : doubleUntil > now
      ? '✨ 關係 ×2'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : null;

  const handleChooseOption = (opt: { name: string; icon: string; isCorrect: boolean }) => {
    if (finished || resolvedCorrect || eliminatedNames.includes(opt.name)) return;

    if (opt.isCorrect) {
      const nextSolved = solvedCount + 1;
      const isAllDone = nextSolved >= TOTAL_BONDS;
      const nextCombo = combo + 1;
      const isDouble = Date.now() < doubleUntil;
      const isHarvest = Date.now() < harvestUntil;

      const base = 120 + Math.min(75, nextCombo * 14) + (isHarvest ? 30 : 0);
      const speedBonus = isAllDone
        ? Math.min(280, Math.max(0, remainingSecRef.current) * 7)
        : 0;
      const earned = Math.round(base * (isDouble ? 2 : 1)) + speedBonus;
      const nextScore = scoreRef.current + earned;
      scoreRef.current = nextScore;

      setScore(nextScore);
      setCombo(nextCombo);
      setSolvedCount(nextSolved);
      setResolvedCorrect(true);
      setEnergy((e) => Math.min(100, e + 24));

      if (isAllDone) {
        setFinished(true);
        partyAudio.playStarFanfare();
        setBanner(
          `🌳 聖經親友關係樹 8 片綠葉全數點亮！速度加碼 +${speedBonus} 分，共 ${nextScore} 分！`,
        );
      } else {
        partyAudio.playMatch(nextCombo);
        setBanner(
          `💚 配對成功！${current.bond.personA} ↔ ${current.bond.personB}：${current.bond.studyNote}（+${earned} 分）`,
        );
      }

      onProgress({
        score: nextScore,
        progress: Math.round((nextSolved / TOTAL_BONDS) * 100),
        combo: nextCombo,
        booksExploredDelta: 1,
        exploredBookId: current.bond.bookId,
        finished: isAllDone,
      });

      if (!isAllDone) {
        schedule(() => {
          setRoundIdx((i) => i + 1);
          setEliminatedNames([]);
          setHintCorrect(false);
          setResolvedCorrect(false);
          setWrongName(null);
        }, 950);
      }
    } else {
      partyAudio.playOops();
      setWrongName(opt.name);
      setEliminatedNames((prev) => Array.from(new Set([...prev, opt.name])));
      if (Date.now() >= harvestUntil) {
        setCombo(0);
      }
      setBanner(`🌱 「${opt.name}」不是這段關係的搭檔喔！再看一次關係提示試試看～`);
      schedule(() => setWrongName(null), 380);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || finished || resolvedCorrect) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate') {
      onDismissDisruption();
      const wrongs = current.options
        .filter((o) => !o.isCorrect && !eliminatedNames.includes(o.name))
        .slice(0, 2)
        .map((o) => o.name);
      setEliminatedNames((prev) => Array.from(new Set([...prev, ...wrongs])));
      setBanner('🌊 分開紅海！已清除 2 個錯誤人選與視線干擾！');
    } else if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      setHintCorrect(true);
      setBanner('💡 智慧明燈！已用金色外框標出正確的聖經親友搭檔！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 溫馨倍增時刻！接下來 8.5 秒每次配對得分 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗保護！答對多拿麥穗分，選錯也不斷連擊！');
    } else {
      const bonus = 90;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      setHintCorrect(true);
      onProgress({
        score: scoreRef.current,
        progress: Math.round((solvedCount / TOTAL_BONDS) * 100),
        combo,
      });
      setBanner(`🌳 發動親友協力技！獲得 +${bonus} 分並亮出正確搭檔提示！`);
    }
  };

  return (
    <div className="minigame-stage family-links-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          🌳 第 {Math.min(TOTAL_BONDS, solvedCount + (finished ? 0 : 1))}/{TOTAL_BONDS} 組
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">🔥 {combo} 連擊</span>
      </div>

      {/* 成長中的 8 葉家族樹進度排 */}
      <div className="family-leaves-row" aria-label={`已點亮 ${solvedCount} 片家族樹葉`}>
        {Array.from({ length: TOTAL_BONDS }, (_, i) => (
          <span key={i} className={`family-leaf-dot ${i < solvedCount ? 'is-lit' : ''}`}>
            {i < solvedCount ? '🌿' : '○'}
          </span>
        ))}
      </div>

      {/* 親友關係連線卡 */}
      <div className="family-bond-card">
        <div className="family-bond-pair-row">
          <div className="family-node node-left">
            <span className="family-node-emoji">{current.bond.iconA}</span>
            <strong>{current.bond.personA}</strong>
          </div>

          <div className="family-ribbon">
            <span className="mini-chip chip-gold">{current.bond.relationTag}</span>
            <small>📖 {current.bond.chapterRef}</small>
          </div>

          <div className={`family-node node-right ${resolvedCorrect ? 'is-matched' : ''}`}>
            <span className="family-node-emoji">
              {resolvedCorrect ? current.bond.iconB : '❓'}
            </span>
            <strong>{resolvedCorrect ? current.bond.personB : '誰是搭檔？'}</strong>
          </div>
        </div>

        <p className="family-bond-clue">{current.bond.clue}</p>
      </div>

      {/* 4 選 1 親友卡片 */}
      <div className="family-options-grid">
        {current.options.map((opt) => {
          const isEliminated = eliminatedNames.includes(opt.name);
          const isWrong = wrongName === opt.name;
          const isHint = hintCorrect && opt.isCorrect;
          const isSolvedChoice = resolvedCorrect && opt.isCorrect;
          return (
            <button
              key={opt.name}
              type="button"
              disabled={isEliminated || resolvedCorrect || finished}
              className={`ark-crate-btn family-opt-btn ${isEliminated ? 'is-eliminated' : ''} ${
                isWrong ? 'is-wrong' : ''
              } ${isHint || isSolvedChoice ? 'is-hinted' : ''}`}
              onClick={() => handleChooseOption(opt)}
            >
              <span className="ark-crate-icon">{opt.icon}</span>
              <span className="ark-crate-label">{opt.name}</span>
            </button>
          );
        })}
      </div>

      {finished && (
        <div className="party-card ark-complete-card" role="status">
          <div className="ark-complete-emoji">🌳💚✨</div>
          <h3>聖經親友關係樹 8 葉全亮！</h3>
          <p>你已串起所有溫馨的聖經家人與摯友（共 {score} 分），等待本局結算中…</p>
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
