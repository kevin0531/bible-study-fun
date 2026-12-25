import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { SkillEffectType } from '../../data/characters';
import {
  LOAVES_GUEST_POOL,
  LoavesFoodKind,
  LoavesGuestDef,
} from '../../data/extraMiniGamesData';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

interface CrowdOrder {
  id: number;
  guest: LoavesGuestDef;
  want: LoavesFoodKind;
}

const GOAL_BASKETS = 12; // 裝滿 12 個籃子（馬太福音 14:20）
const ORDERS_PER_BASKET = 2; // 每送出 2 份愛心餐點裝滿 1 籃（共 24 份即可滿 12 籃！）
const TOTAL_ORDERS_GOAL = GOAL_BASKETS * ORDERS_PER_BASKET;

const WANT_META: Record<LoavesFoodKind, { emoji: string; label: string }> = {
  bread: { emoji: '🍞', label: '大麥餅' },
  fish: { emoji: '🐟', label: '烤小魚' },
  combo: { emoji: '🧺', label: '餅和魚套餐' },
};

function generateOrders(seed: number, count: number): CrowdOrder[] {
  const rng = createSeededRng(seed ^ 0x5214);
  const kinds: LoavesFoodKind[] = ['bread', 'fish', 'combo'];
  const out: CrowdOrder[] = [];
  for (let i = 0; i < count; i++) {
    const guest = LOAVES_GUEST_POOL[Math.floor(rng() * LOAVES_GUEST_POOL.length)];
    // 前幾份偏單品讓玩家快速上手，之後加入套餐增加節奏感
    const want = i < 4 ? (i % 2 === 0 ? 'bread' : 'fish') : kinds[Math.floor(rng() * kinds.length)];
    out.push({ id: i + 1, guest, want });
  }
  return out;
}

export const LoavesFishesRelayGame: React.FC<MiniGameComponentProps> = ({
  seed,
  myPlayer,
  players,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const orders = useMemo(() => generateOrders(seed, 80), [seed]);

  const [orderIdx, setOrderIdx] = useState(0);
  const [servedCount, setServedCount] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(35);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [autoAnyUntil, setAutoAnyUntil] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [banner, setBanner] = useState(
    '🧺 看草地上第一位夥伴想領什麼餐點，按下方對應按鈕快速分送，一起裝滿 12 個籃子！',
  );

  const scoreRef = useRef(0);
  const servedRef = useRef(0);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const nextExpiry = [doubleUntil, harvestUntil, autoAnyUntil]
      .filter((ts) => ts > Date.now())
      .sort((a, b) => a - b)[0];
    if (!nextExpiry) return;
    const t = window.setTimeout(() => {
      const nowTs = Date.now();
      if (doubleUntil && doubleUntil <= nowTs) setDoubleUntil(0);
      if (harvestUntil && harvestUntil <= nowTs) setHarvestUntil(0);
      if (autoAnyUntil && autoAnyUntil <= nowTs) setAutoAnyUntil(0);
    }, Math.max(60, nextExpiry - Date.now() + 30));
    return () => window.clearTimeout(t);
  }, [doubleUntil, harvestUntil, autoAnyUntil]);

  const activeOrder = orders[orderIdx % orders.length];
  const nextTwo = [orders[(orderIdx + 1) % orders.length], orders[(orderIdx + 2) % orders.length]];
  const basketsFilled = Math.min(GOAL_BASKETS, Math.floor(servedCount / ORDERS_PER_BASKET));
  const myPct = Math.min(100, Math.round((servedCount / TOTAL_ORDERS_GOAL) * 100));

  const teamPct = useMemo(() => {
    if (players.length <= 1) return myPct;
    const sum = players.reduce(
      (acc, p) => acc + (p.id === myPlayer.id ? myPct : p.roundProgress),
      0,
    );
    return Math.min(100, Math.round(sum / players.length));
  }, [players, myPlayer.id, myPct]);

  const now = Date.now();
  const isBlessedAny = autoAnyUntil > now;
  const activeBuffLabel = isBlessedAny
    ? '✨ 萬能祝福餐中'
    : doubleUntil > now
      ? '✨ 分享 ×2'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : null;

  const serveOrder = (choice: LoavesFoodKind) => {
    const isCorrect = isBlessedAny || choice === activeOrder.want;
    if (isCorrect) {
      const nextCombo = combo + 1;
      const isDouble = Date.now() < doubleUntil;
      const isHarvest = Date.now() < harvestUntil;
      const earned = Math.round((68 + Math.min(60, nextCombo * 9) + (isHarvest ? 20 : 0)) * (isDouble ? 2 : 1));
      const nextScore = scoreRef.current + earned;
      scoreRef.current = nextScore;
      servedRef.current += 1;

      const nextBaskets = Math.floor(servedRef.current / ORDERS_PER_BASKET);
      const justCompleted12 = servedRef.current === TOTAL_ORDERS_GOAL;

      setScore(nextScore);
      setServedCount(servedRef.current);
      setCombo(nextCombo);
      setOrderIdx((i) => i + 1);
      setEnergy((e) => Math.min(100, e + 14));

      if (justCompleted12) {
        partyAudio.playStarFanfare();
        setBanner('🎉 裝滿整整 12 個籃子啦！繼續分享還能狂刷高分挑戰 TOP 6！');
      } else {
        partyAudio.playMatch(nextCombo);
        setBanner(
          `✅ 溫暖送出「${WANT_META[activeOrder.want].emoji} ${WANT_META[activeOrder.want].label}」給${activeOrder.guest.groupName}！（+${earned} 分，已滿 ${Math.min(GOAL_BASKETS, nextBaskets)}/12 籃）`,
        );
      }

      onProgress({
        score: nextScore,
        progress: Math.min(100, Math.round((servedRef.current / TOTAL_ORDERS_GOAL) * 100)),
        combo: nextCombo,
        booksExploredDelta: servedRef.current % 4 === 0 ? 1 : 0,
        exploredBookId: 'mat',
      });
    } else {
      partyAudio.playOops();
      setWrongFlash(true);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => {
        setWrongFlash(false);
        flashTimerRef.current = null;
      }, 300);
      if (Date.now() >= harvestUntil) {
        setCombo(0);
      }
      setBanner(
        `🧺 ${activeOrder.guest.groupName}正在等的是「${WANT_META[activeOrder.want].emoji} ${WANT_META[activeOrder.want].label}」喔！`,
      );
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate' || skillType === 'reveal' || skillType === 'wisdom_hint') {
      onDismissDisruption();
      setAutoAnyUntil(Date.now() + 6500);
      setBanner('✨ 豐盛祝福降臨！接下來 6.5 秒按哪個食物鈕都能完美送餐！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 滿載愛心分享！接下來 8.5 秒每次送餐分數 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗保護！送餐多拿麥穗分，按錯也不斷連擊！');
    } else {
      const boost = 110;
      scoreRef.current += boost;
      servedRef.current += 2;
      setScore(scoreRef.current);
      setServedCount(servedRef.current);
      setOrderIdx((i) => i + 2);
      onProgress({
        score: scoreRef.current,
        progress: Math.min(100, Math.round((servedRef.current / TOTAL_ORDERS_GOAL) * 100)),
        combo,
      });
      setBanner(`🧺 發動協力接力技！立刻送出 2 份餐點（+1 籃、+${boost} 分）！`);
    }
  };

  return (
    <div className="minigame-stage loaves-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">🧺 已裝滿 {basketsFilled}/{GOAL_BASKETS} 籃</span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">🔥 {combo} 連擊</span>
      </div>

      {/* 多人同心裝滿 12 籃進度條 */}
      {players.length > 1 && (
        <div className="ark-team-strip">
          <div className="ark-team-head">
            <strong>🤝 全隊同心分享進度（馬太福音 14 章）</strong>
            <span>{teamPct}%</span>
          </div>
          <div className="ark-team-track">
            <div className="ark-team-fill" style={{ width: `${teamPct}%` }} />
          </div>
          <div className="ark-team-avatars">
            {players.map((p) => (
              <span
                key={p.id}
                className={`ark-builder-chip ${p.id === myPlayer.id ? 'is-me' : ''}`}
              >
                <CharacterAvatar characterId={p.characterId} size={22} />
                <span>{p.name}</span>
                <em>{p.id === myPlayer.id ? myPct : p.roundProgress}%</em>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 12 籃視覺進度排 */}
      <div className="baskets-visual-row" aria-label={`目前已完成 ${basketsFilled} 個籃子`}>
        {Array.from({ length: GOAL_BASKETS }, (_, i) => (
          <span
            key={i}
            className={`basket-slot-dot ${i < basketsFilled ? 'is-filled' : ''}`}
          >
            {i < basketsFilled ? '🧺' : '○'}
          </span>
        ))}
      </div>

      {/* 草地排隊分餐舞台 */}
      <div className={`loaves-queue-stage ${wrongFlash ? 'is-shake' : ''}`}>
        <div className="loaves-front-guest">
          <span className="mini-chip chip-green">現在分送給這位夥伴 👇</span>
          <div className="front-guest-body">
            <span className="front-guest-avatar">{activeOrder.guest.avatar}</span>
            <div className="front-guest-bubble">
              <strong>{activeOrder.guest.groupName}</strong>
              <span className="want-highlight">
                想要：{WANT_META[activeOrder.want].emoji} {WANT_META[activeOrder.want].label}
              </span>
            </div>
          </div>
        </div>

        <div className="loaves-next-preview">
          <span>接著排隊：</span>
          {nextTwo.map((o) => (
            <span key={o.id} className="next-guest-pill">
              {o.guest.avatar} {WANT_META[o.want].emoji}
            </span>
          ))}
        </div>
      </div>

      {/* 3 顆超大好按分送按鈕 */}
      <div className="loaves-serve-btns">
        <button
          type="button"
          className="party-btn btn-amber loaves-serve-btn"
          onClick={() => serveOrder('bread')}
        >
          <span className="serve-emoji">🍞</span>
          <strong>大麥餅</strong>
        </button>
        <button
          type="button"
          className="party-btn btn-teal loaves-serve-btn"
          onClick={() => serveOrder('fish')}
        >
          <span className="serve-emoji">🐟</span>
          <strong>烤小魚</strong>
        </button>
        <button
          type="button"
          className="party-btn btn-green loaves-serve-btn"
          onClick={() => serveOrder('combo')}
        >
          <span className="serve-emoji">🧺</span>
          <strong>餅和魚套餐</strong>
        </button>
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
