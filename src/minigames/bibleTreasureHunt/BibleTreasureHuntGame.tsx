import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { SkillEffectType } from '../../data/characters';
import {
  ALL_TREASURE_DECOYS,
  TREASURE_HUNT_ROUNDS,
  TreasureHuntRound,
  TreasureItem,
} from '../../data/extraMiniGamesData';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const TOTAL_ROUNDS = 5;

interface PreparedHuntRound {
  round: TreasureHuntRound;
  gridItems: TreasureItem[]; // 3 件正解 + 6 件干擾 = 9 件（3×3 文物桌）
  correctIds: Set<string>;
}

function buildHuntRounds(seed: number): PreparedHuntRound[] {
  const rng = createSeededRng(seed ^ 0x8842);
  const picked = seededShuffle(TREASURE_HUNT_ROUNDS, rng).slice(0, TOTAL_ROUNDS);

  return picked.map((round) => {
    const correctIds = new Set(round.correctItems.map((i) => i.id));
    const decoys = seededShuffle(
      ALL_TREASURE_DECOYS.filter((d) => !correctIds.has(d.id)),
      rng,
    ).slice(0, 6);
    const gridItems = seededShuffle([...round.correctItems, ...decoys], rng);
    return { round, gridItems, correctIds };
  });
}

export const BibleTreasureHuntGame: React.FC<MiniGameComponentProps> = ({
  seed,
  remainingSec,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const preparedRounds = useMemo(() => buildHuntRounds(seed), [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [hintGlow, setHintGlow] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [lockInput, setLockInput] = useState(false);
  const [finished, setFinished] = useState(false);
  const [banner, setBanner] = useState('🏺 從 9 件聖經文物中，找出屬於這位人物的 3 件隨身寶物！');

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

  const current = preparedRounds[roundIdx] ?? preparedRounds[0];
  const now = Date.now();
  const activeBuffLabel = hintGlow
    ? '✨ 寶物發光中'
    : doubleUntil > now
      ? '✨ 尋寶 ×2'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : null;

  const collectTreasure = (item: TreasureItem) => {
    const nextFound = Array.from(new Set([...foundIds, item.id]));
    const nextCombo = combo + 1;
    const isDouble = Date.now() < doubleUntil;
    const isHarvest = Date.now() < harvestUntil;
    const roundCleared = nextFound.length >= 3;
    const isAllDone = roundCleared && roundIdx + 1 >= TOTAL_ROUNDS;

    const base = 90 + Math.min(60, nextCombo * 12) + (roundCleared ? 110 : 0) + (isHarvest ? 25 : 0);
    const speedBonus = isAllDone
      ? Math.min(300, Math.max(0, remainingSecRef.current) * 8)
      : 0;
    const earned = Math.round(base * (isDouble ? 2 : 1)) + speedBonus;
    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;

    setScore(nextScore);
    setCombo(nextCombo);
    setFoundIds(nextFound);
    setEnergy((e) => Math.min(100, e + 20));

    if (isAllDone) {
      setFinished(true);
      partyAudio.playStarFanfare();
      setBanner(`🏆 5 位聖經人物的 15 件寶物全部尋獲！速度加碼 +${speedBonus} 分，共 ${nextScore} 分！`);
    } else if (roundCleared) {
      partyAudio.playStarFanfare();
      setBanner(`🎉 找齊「${current.round.personName}」3 件寶物！${current.round.studyNote}（+${earned} 分）`);
    } else {
      partyAudio.playMatch(nextCombo);
      setBanner(`✅ 找到「${item.icon} ${item.label}」！還差 ${3 - nextFound.length} 件寶物（+${earned} 分）`);
    }

    const totalFoundSoFar = roundIdx * 3 + nextFound.length;
    onProgress({
      score: nextScore,
      progress: Math.round((totalFoundSoFar / (TOTAL_ROUNDS * 3)) * 100),
      combo: nextCombo,
      booksExploredDelta: roundCleared ? 1 : 0,
      exploredBookId: roundCleared ? current.round.bookId : undefined,
      finished: isAllDone,
    });

    if (roundCleared && !isAllDone) {
      setLockInput(true);
      schedule(() => {
        setRoundIdx((i) => i + 1);
        setFoundIds([]);
        setWrongIds([]);
        setHintGlow(false);
        setLockInput(false);
      }, 950);
    }
  };

  const handleTapTreasure = (item: TreasureItem) => {
    if (finished || lockInput) return;
    if (foundIds.includes(item.id) || wrongIds.includes(item.id)) return;

    if (current.correctIds.has(item.id)) {
      collectTreasure(item);
    } else {
      partyAudio.playOops();
      setWrongIds((prev) => Array.from(new Set([...prev, item.id])));
      if (Date.now() >= harvestUntil) {
        setCombo(0);
      }
      setBanner(`🏺 「${item.label}」是別位聖經人物的物品喔！再看看人物提示找找～`);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || finished || lockInput) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate') {
      onDismissDisruption();
      const missing = current.round.correctItems.find((c) => !foundIds.includes(c.id));
      if (missing) {
        collectTreasure(missing);
        setBanner(`🌊 分開紅海！直接幫你找到「${missing.icon} ${missing.label}」並清除干擾！`);
      }
    } else if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      setHintGlow(true);
      setBanner('💡 智慧明燈照亮文物桌！所有正確寶物已亮起金框！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 黃金尋寶時刻！接下來 8.5 秒每次找到寶物分數 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗啟動！找寶額外加分，點錯也不斷連擊！');
    } else {
      const wrongs = current.gridItems
        .filter((it) => !current.correctIds.has(it.id) && !wrongIds.includes(it.id))
        .slice(0, 3)
        .map((it) => it.id);
      setWrongIds((prev) => Array.from(new Set([...prev, ...wrongs])));
      const bonus = 85;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.round(((roundIdx * 3 + foundIds.length) / (TOTAL_ROUNDS * 3)) * 100),
        combo,
      });
      setBanner(`✨ 發動尋寶技能！清除 3 件干擾物品並獲得 +${bonus} 分！`);
    }
  };

  return (
    <div className="minigame-stage treasure-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          🏺 第 {Math.min(TOTAL_ROUNDS, roundIdx + 1)}/{TOTAL_ROUNDS} 位人物
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">
          已找到 {foundIds.length}/3 件・🔥 {combo} 連擊
        </span>
      </div>

      {/* 目標聖經人物尋寶令 */}
      <div className="treasure-hero-card">
        <CharacterAvatar characterId={current.round.characterId} size={62} />
        <div className="treasure-hero-info">
          <div className="treasure-hero-top">
            <strong>尋找「{current.round.personName}」的 3 件寶物</strong>
            <span className="mini-chip chip-gold">📖 {current.round.chapterRef}</span>
          </div>
          <p>{current.round.hint}</p>
        </div>
      </div>

      {/* 3×3 古代文物尋寶桌 */}
      <div className="treasure-grid-3x3" aria-label="9 件聖經古代文物尋寶桌">
        {current.gridItems.map((item) => {
          const isFound = foundIds.includes(item.id);
          const isWrong = wrongIds.includes(item.id);
          const isHinted = hintGlow && current.correctIds.has(item.id) && !isFound;
          return (
            <button
              key={item.id}
              type="button"
              disabled={isFound || isWrong || lockInput || finished}
              className={`treasure-tile ${isFound ? 'is-found' : ''} ${
                isWrong ? 'is-wrong' : ''
              } ${isHinted ? 'is-hinted' : ''}`}
              onClick={() => handleTapTreasure(item)}
            >
              <span className="treasure-emoji">{item.icon}</span>
              <strong>{isFound ? `✓ ${item.label}` : item.label}</strong>
            </button>
          );
        })}
      </div>

      {finished && (
        <div className="party-card ark-complete-card" role="status">
          <div className="ark-complete-emoji">🏺✨🏆</div>
          <h3>15 件聖經寶物全數尋獲！</h3>
          <p>恭喜完成尋寶挑戰（共 {score} 分），等待本局結算中…</p>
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
