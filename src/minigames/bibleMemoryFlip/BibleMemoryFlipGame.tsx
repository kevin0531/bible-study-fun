import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { BIBLE_BOOKS_BY_ID } from '../../data/bibleBooks';
import { CharacterId, SkillEffectType } from '../../data/characters';
import { TRAIT_LINK_PAIRS, TraitLinkPair } from '../../data/traitQuestions';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const PAIRS_PER_BOARD = 6; // 6 組 = 12 張卡片（4×3 或手機 3×4）

interface MemoryCard {
  cardId: string;
  pairId: string;
  side: 'person' | 'trait';
  label: string;
  icon: string;
  characterId?: CharacterId;
  bookId: string;
  note: string;
}

function buildMemoryDeck(pool: TraitLinkPair[], waveIndex: number, seed: number): MemoryCard[] {
  const rng = createSeededRng(seed + waveIndex * 1301);
  const start = (waveIndex * PAIRS_PER_BOARD) % pool.length;
  const picked: TraitLinkPair[] = [];
  for (let i = 0; i < PAIRS_PER_BOARD; i++) {
    picked.push(pool[(start + i) % pool.length]);
  }

  const cards: MemoryCard[] = [];
  for (const pair of picked) {
    cards.push({
      cardId: `${pair.id}-p-${waveIndex}`,
      pairId: pair.id,
      side: 'person',
      label: pair.person,
      icon: pair.icon,
      characterId: pair.characterId,
      bookId: pair.bookId,
      note: pair.note,
    });
    cards.push({
      cardId: `${pair.id}-t-${waveIndex}`,
      pairId: pair.id,
      side: 'trait',
      label: pair.trait,
      icon: pair.icon,
      bookId: pair.bookId,
      note: pair.note,
    });
  }
  return seededShuffle(cards, rng);
}

export const BibleMemoryFlipGame: React.FC<MiniGameComponentProps> = ({
  seed,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const shuffledPool = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x77b3);
    return seededShuffle(TRAIT_LINK_PAIRS, rng);
  }, [seed]);

  const [waveIndex, setWaveIndex] = useState(0);
  const [cards, setCards] = useState<MemoryCard[]>(() => buildMemoryDeck(shuffledPool, 0, seed));
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [openCardIds, setOpenCardIds] = useState<string[]>([]);
  const [peekAll, setPeekAll] = useState(true);
  const [lockInput, setLockInput] = useState(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [banner, setBanner] = useState('👀 先記住位置！馬上蓋牌開始翻翻樂配對！');

  const scoreRef = useRef(0);
  const totalPairsMatchedRef = useRef(0);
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

  // 每波開局先全場亮牌 1.8 秒，讓小朋友與長輩都能輕鬆上手！
  useEffect(() => {
    setPeekAll(true);
    setBanner('👀 先記住牌面位置！1.8 秒後蓋牌開始配對～');
    const tid = window.setTimeout(() => {
      setPeekAll(false);
      setBanner('翻開兩張卡片，把「聖經人物」和「經典故事」配成一對！');
    }, 1800);
    timersRef.current.push(tid);
    return () => window.clearTimeout(tid);
  }, [waveIndex]);

  // 收到約拿海霧泡泡干擾時，輕輕對調 2 張未配對的卡片位置
  useEffect(() => {
    if (
      incomingDisruption &&
      !incomingDisruption.blockedByShield &&
      incomingDisruption.kind === 'bubble_shuffle'
    ) {
      setCards((prev) => {
        const unmatchedIndices = prev
          .map((c, idx) => (!matchedPairIds.includes(c.pairId) ? idx : -1))
          .filter((idx) => idx >= 0);
        if (unmatchedIndices.length < 2) return prev;
        const copy = [...prev];
        const a = unmatchedIndices[0];
        const b = unmatchedIndices[unmatchedIndices.length - 1];
        [copy[a], copy[b]] = [copy[b], copy[a]];
        return copy;
      });
    }
  }, [incomingDisruption, matchedPairIds]);

  // Buff 到期後準時清除 UI 標籤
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

  const now = Date.now();
  const activeBuffLabel = peekAll
    ? '👀 全場透視中'
    : doubleUntil > now
      ? '✨ 雙倍積分中'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : null;

  const completeMatchedPair = (pairId: string, cardRef: MemoryCard) => {
    const nextMatched = Array.from(new Set([...matchedPairIds, pairId]));
    const nextCombo = combo + 1;
    const isDouble = Date.now() < doubleUntil;
    const isHarvest = Date.now() < harvestUntil;
    const basePts = 120 + Math.min(90, nextCombo * 18) + (isHarvest ? 35 : 0);
    const boardClearBonus = nextMatched.length >= PAIRS_PER_BOARD ? 180 : 0;
    const earned = Math.round((basePts + boardClearBonus) * (isDouble ? 2 : 1));

    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;
    totalPairsMatchedRef.current += 1;

    setScore(nextScore);
    setCombo(nextCombo);
    setEnergy((e) => Math.min(100, e + 24));
    setMatchedPairIds(nextMatched);
    setOpenCardIds([]);

    const bookName = BIBLE_BOOKS_BY_ID[cardRef.bookId]?.name ?? '';
    if (boardClearBonus > 0) {
      partyAudio.playStarFanfare();
      setBanner(`🎉 全盤 6 組清空！加贈全清獎，共 +${earned} 分！準備發下一輪新牌～`);
    } else {
      partyAudio.playMatch(nextCombo);
      setBanner(`✅ 配對成功！📖 ${bookName}：${cardRef.note}（+${earned} 分）`);
    }

    onProgress({
      score: nextScore,
      progress: Math.min(100, Math.round((totalPairsMatchedRef.current / 12) * 100)),
      combo: nextCombo,
      booksExploredDelta: 1,
      exploredBookId: cardRef.bookId,
    });

    if (nextMatched.length >= PAIRS_PER_BOARD) {
      setLockInput(true);
      schedule(() => {
        const nextWave = waveIndex + 1;
        setWaveIndex(nextWave);
        setCards(buildMemoryDeck(shuffledPool, nextWave, seed));
        setMatchedPairIds([]);
        setOpenCardIds([]);
        setLockInput(false);
      }, 950);
    }
  };

  const handleCardTap = (card: MemoryCard) => {
    if (peekAll || lockInput) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (openCardIds.includes(card.cardId)) return;

    partyAudio.playFlip();

    if (openCardIds.length === 0) {
      setOpenCardIds([card.cardId]);
      return;
    }

    if (openCardIds.length === 1) {
      const firstCard = cards.find((c) => c.cardId === openCardIds[0]);
      if (!firstCard) {
        setOpenCardIds([card.cardId]);
        return;
      }

      const pairSelection = [firstCard.cardId, card.cardId];
      setOpenCardIds(pairSelection);

      if (firstCard.pairId === card.pairId && firstCard.side !== card.side) {
        setLockInput(true);
        schedule(() => {
          completeMatchedPair(card.pairId, card);
          setLockInput(false);
        }, 260);
      } else {
        setLockInput(true);
        if (Date.now() >= harvestUntil) {
          setCombo(0);
        }
        setBanner('記住這兩張的位置喔！再翻一組試試看～');
        schedule(() => {
          partyAudio.playOops();
          setOpenCardIds([]);
          setLockInput(false);
        }, 680);
      }
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || lockInput) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    const remainingCard = cards.find((c) => !matchedPairIds.includes(c.pairId));

    if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      setPeekAll(true);
      setBanner('🔍 洞察全場！所有卡片翻開偷看 2.2 秒，快記住位置！');
      schedule(() => {
        setPeekAll(false);
      }, 2200);
    } else if (skillType === 'eliminate' && remainingCard) {
      onDismissDisruption();
      completeMatchedPair(remainingCard.pairId, remainingCard);
      setBanner('🌊 分開紅海！直接幫你自動配對 1 組並清除干擾！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 接下來 8.5 秒每次翻對配對，分數直接 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗啟動！翻對多拿麥穗分，翻錯也不會斷連擊！');
    } else if (
      skillType === 'scroll_peek' ||
      skillType === 'bubble_shuffle' ||
      skillType === 'slow_time'
    ) {
      const boost = 90;
      scoreRef.current += boost;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.min(100, Math.round((totalPairsMatchedRef.current / 12) * 100)),
        combo,
      });
      setBanner(`✨ 發動角色互動技！獲得 +${boost} 分並向對手送出趣味干擾！`);
    } else {
      setBanner('🛡️ 彩虹方舟護盾已展開，穩穩保護你的記憶節奏！');
    }
  };

  return (
    <div className="minigame-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">第 {waveIndex + 1} 盤</span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">
          已完成 {matchedPairIds.length}/{PAIRS_PER_BOARD} 組・🔥 {combo} 連擊
        </span>
      </div>

      <div className="study-nugget-bar" role="status" aria-live="polite">
        {banner}
      </div>

      {/* 12 張記憶翻翻樂卡牌網格 */}
      <div className="memory-flip-grid" aria-label="12 張聖經記憶翻翻樂卡牌">
        {cards.map((card) => {
          const isMatched = matchedPairIds.includes(card.pairId);
          const isFaceUp = peekAll || isMatched || openCardIds.includes(card.cardId);
          return (
            <button
              key={card.cardId}
              type="button"
              disabled={isMatched || peekAll}
              className={`memory-card ${isFaceUp ? 'is-face-up' : 'is-face-down'} ${
                isMatched ? 'is-matched' : ''
              } ${card.side === 'person' ? 'side-person' : 'side-trait'}`}
              onClick={() => handleCardTap(card)}
              aria-label={isFaceUp ? `${card.label}` : '翻開這張聖經記憶卡'}
            >
              {isFaceUp ? (
                <div className="memory-card-front">
                  <span className="memory-side-tag">
                    {isMatched ? '✓ 配對' : card.side === 'person' ? '人物' : '故事'}
                  </span>
                  {card.side === 'person' && card.characterId ? (
                    <CharacterAvatar characterId={card.characterId} size={46} />
                  ) : (
                    <span className="memory-big-icon">{card.icon}</span>
                  )}
                  <strong className="memory-card-label">{card.label}</strong>
                </div>
              ) : (
                <div className="memory-card-back">
                  <span className="memory-back-star">🌟</span>
                  <span className="memory-back-text">翻開</span>
                </div>
              )}
            </button>
          );
        })}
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
