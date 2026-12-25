import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng } from '../../board/boardEngine';
import { SkillEffectType } from '../../data/characters';
import { FISHING_MISSIONS, FishingMission } from '../../data/extraMiniGamesData';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

interface FloatingFishItem {
  uid: number;
  lane: 0 | 1 | 2;
  /** 0..100 水平百分比位置 */
  xPct: number;
  speed: number; // % per tick
  direction: 1 | -1;
  icon: string;
  label: string;
  isGood: boolean;
  caught?: boolean;
}

const TARGET_CATCH_GOAL = 12;

export const GalileeFishingGame: React.FC<MiniGameComponentProps> = ({
  seed,
  remainingSec,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const mission: FishingMission = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x1a9d);
    return FISHING_MISSIONS[Math.floor(rng() * FISHING_MISSIONS.length)] ?? FISHING_MISSIONS[0];
  }, [seed]);

  const [items, setItems] = useState<FloatingFishItem[]>([]);
  const [caughtCount, setCaughtCount] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [slowUntil, setSlowUntil] = useState(0);
  const [glowGoodUntil, setGlowGoodUntil] = useState(0);
  const [banner, setBanner] = useState(`🎣 ${mission.prompt}`);

  const scoreRef = useRef(0);
  const caughtRef = useRef(0);
  const comboRef = useRef(0);
  const uidCounterRef = useRef(1);
  const slowUntilRef = useRef(0);
  slowUntilRef.current = slowUntil;
  const remainingSecRef = useRef(remainingSec);
  remainingSecRef.current = remainingSec;

  // 收到約拿海霧泡泡干擾時，湖中魚群俏皮地瞬間反向游動！
  useEffect(() => {
    if (
      incomingDisruption &&
      !incomingDisruption.blockedByShield &&
      incomingDisruption.kind === 'bubble_shuffle'
    ) {
      setItems((prev) =>
        prev.map((it) => ({
          ...it,
          direction: (it.direction === 1 ? -1 : 1) as 1 | -1,
        })),
      );
    }
  }, [incomingDisruption]);

  // Buff 到期後準時刷新 UI
  useEffect(() => {
    const nextExpiry = [doubleUntil, harvestUntil, slowUntil, glowGoodUntil]
      .filter((ts) => ts > Date.now())
      .sort((a, b) => a - b)[0];
    if (!nextExpiry) return;
    const t = window.setTimeout(() => {
      const nowTs = Date.now();
      if (doubleUntil && doubleUntil <= nowTs) setDoubleUntil(0);
      if (harvestUntil && harvestUntil <= nowTs) setHarvestUntil(0);
      if (slowUntil && slowUntil <= nowTs) setSlowUntil(0);
      if (glowGoodUntil && glowGoodUntil <= nowTs) setGlowGoodUntil(0);
    }, Math.max(60, nextExpiry - Date.now() + 30));
    return () => window.clearTimeout(t);
  }, [doubleUntil, harvestUntil, slowUntil, glowGoodUntil]);

  // 湖面定時生成與游動動畫（60ms 順暢刷新，效能輕量）
  useEffect(() => {
    const spawnOne = (startInside = false): FloatingFishItem => {
      const id = uidCounterRef.current++;
      const lane = (id % 3) as 0 | 1 | 2;
      const direction: 1 | -1 = lane === 1 ? -1 : 1;
      const isGood = Math.random() < 0.62;
      const pool = isGood ? mission.goodItems : mission.decoyItems;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      const speed = 1.05 + Math.random() * 0.85;
      const xPct = startInside
        ? 14 + Math.random() * 72
        : direction === 1
          ? -8
          : 108;
      return {
        uid: id,
        lane,
        xPct,
        speed,
        direction,
        icon: picked.icon,
        label: picked.label,
        isGood,
      };
    };

    // 開局先預放 5 個游動目標，零等待秒開玩
    setItems([spawnOne(true), spawnOne(true), spawnOne(true), spawnOne(true), spawnOne(true)]);

    const moveTick = window.setInterval(() => {
      const speedFactor = Date.now() < slowUntilRef.current ? 0.45 : 1;
      setItems((prev) =>
        prev
          .map((item) => ({
            ...item,
            xPct: item.xPct + item.direction * item.speed * speedFactor,
          }))
          .filter((item) => !item.caught && item.xPct > -14 && item.xPct < 114),
      );
    }, 65);

    const spawnTick = window.setInterval(() => {
      setItems((prev) => (prev.length >= 9 ? prev : [...prev, spawnOne(false)]));
    }, 760);

    return () => {
      window.clearInterval(moveTick);
      window.clearInterval(spawnTick);
    };
  }, [mission]);

  const now = Date.now();
  const showGoodGlow = glowGoodUntil > now;
  const activeBuffLabel =
    doubleUntil > now
      ? '✨ 雙倍漁獲'
      : slowUntil > now
        ? '🎵 湖面慢動作'
        : showGoodGlow
          ? '💡 寶物發光中'
          : harvestUntil > now
            ? '🌾 麥穗保護中'
            : null;

  const awardCatch = (count: number, labelNote: string, bonusExtra = 0) => {
    const nextCombo = comboRef.current + count;
    comboRef.current = nextCombo;
    const isDouble = Date.now() < doubleUntil;
    const isHarvest = Date.now() < harvestUntil;
    const base = count * (85 + Math.min(60, nextCombo * 10) + (isHarvest ? 25 : 0)) + bonusExtra;
    const earned = Math.round(base * (isDouble ? 2 : 1));
    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;
    caughtRef.current += count;

    setScore(nextScore);
    setCaughtCount(caughtRef.current);
    setCombo(nextCombo);
    setEnergy((e) => Math.min(100, e + count * 16));
    partyAudio.playMatch(nextCombo);
    setBanner(`${labelNote}（+${earned} 分，已收穫 ${caughtRef.current} 件！）`);

    onProgress({
      score: nextScore,
      progress: Math.min(100, Math.round((caughtRef.current / TARGET_CATCH_GOAL) * 100)),
      combo: nextCombo,
      booksExploredDelta: caughtRef.current % 3 === 0 ? 1 : 0,
      exploredBookId: mission.bookId,
    });
  };

  const handleTapItem = (target: FloatingFishItem) => {
    setItems((prev) => prev.filter((it) => it.uid !== target.uid));
    if (target.isGood) {
      awardCatch(1, `🎣 成功拉起「${target.icon} ${target.label}」`);
    } else {
      partyAudio.playOops();
      if (Date.now() >= harvestUntil) {
        comboRef.current = 0;
        setCombo(0);
      }
      setBanner(`💦 哎呀！拉到「${target.icon} ${target.label}」囉，專心找任務指定目標！`);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'net_frenzy' || skillType === 'eliminate') {
      // 彼得主場滿載漁網：一口氣把湖面所有正確目標全部收網！
      onDismissDisruption();
      const goodOnScreen = items.filter((it) => it.isGood);
      setItems((prev) => prev.filter((it) => !it.isGood));
      const count = Math.max(1, goodOnScreen.length);
      awardCatch(count, `🐟 滿載漁網大豐收！一次撈起湖面 ${count} 件寶物`, 70);
    } else if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      setGlowGoodUntil(Date.now() + 8000);
      setBanner('💡 智慧明燈照亮湖面！接下來 8 秒所有正確寶物都會發出金光！');
    } else if (skillType === 'slow_time') {
      setSlowUntil(Date.now() + 7500);
      setBanner('🎵 溫柔豎琴平靜湖面！游動速度放慢 7.5 秒，超好點！');
    } else if (skillType === 'double_score') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 黃金收網時刻！接下來 8.5 秒每次捕獲分數直接 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗保護！每次捕獲多加分，點到水草也不會斷連擊！');
    } else {
      awardCatch(1, '🛡️ 角色技能加速收網！獲得護盾與額外漁獲', 90);
    }
  };

  return (
    <div className="minigame-stage fishing-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">🎣 已收網 {caughtCount} 件</span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">🔥 {combo} 連擊</span>
      </div>

      {/* 任務指示條 */}
      <div className="fishing-mission-bar">
        <div className="fishing-mission-head">
          <strong>{mission.title}</strong>
          <span className="mini-chip chip-gold">📖 {mission.chapterRef}</span>
        </div>
        <div className="fishing-target-chips">
          <span>目標：</span>
          {mission.goodItems.map((g) => (
            <span key={g.label} className="mini-chip chip-green">
              {g.icon} {g.label}
            </span>
          ))}
        </div>
      </div>

      {/* 3 水道動畫加利利湖 */}
      <div className="galilee-lake-arena" aria-label="加利利湖水面捕魚區">
        <div className="lake-sun-strip">
          <span>⛵ 加利利湖畔</span>
          <span>👆 點擊游過的目標收進漁網！</span>
        </div>

        {[0, 1, 2].map((laneIdx) => (
          <div key={laneIdx} className={`lake-lane lane-${laneIdx}`}>
            {items
              .filter((it) => it.lane === laneIdx)
              .map((it) => (
                <button
                  key={it.uid}
                  type="button"
                  className={`lake-fish-token ${
                    showGoodGlow && it.isGood ? 'is-glow-good' : ''
                  } ${it.direction === -1 ? 'face-left' : 'face-right'}`}
                  style={{ left: `${it.xPct}%` }}
                  onClick={() => handleTapItem(it)}
                  aria-label={`點選 ${it.label}`}
                >
                  <span className="fish-token-emoji">{it.icon}</span>
                  <span className="fish-token-label">{it.label}</span>
                </button>
              ))}
          </div>
        ))}
      </div>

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
