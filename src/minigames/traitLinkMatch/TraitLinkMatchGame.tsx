import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { BIBLE_BOOKS_BY_ID } from '../../data/bibleBooks';
import { SkillEffectType } from '../../data/characters';
import { TRAIT_LINK_PAIRS, TraitLinkPair } from '../../data/traitQuestions';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const PAIRS_PER_WAVE = 4;

interface WaveBoard {
  waveIndex: number;
  mode: 'trait' | 'book';
  leftItems: TraitLinkPair[];
  rightItems: TraitLinkPair[];
}

function buildWave(pool: TraitLinkPair[], waveIndex: number, seed: number): WaveBoard {
  const rng = createSeededRng(seed + waveIndex * 997);
  const start = (waveIndex * PAIRS_PER_WAVE) % pool.length;
  const picked: TraitLinkPair[] = [];
  for (let i = 0; i < PAIRS_PER_WAVE; i++) {
    picked.push(pool[(start + i) % pool.length]);
  }
  const mode: 'trait' | 'book' = waveIndex > 0 && waveIndex % 3 === 2 ? 'book' : 'trait';
  return {
    waveIndex,
    mode,
    leftItems: seededShuffle(picked, rng),
    rightItems: seededShuffle(picked, rng),
  };
}

export const TraitLinkMatchGame: React.FC<MiniGameComponentProps> = ({
  seed,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const shuffledPool = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x51a9);
    return seededShuffle(TRAIT_LINK_PAIRS, rng);
  }, [seed]);

  const [wave, setWave] = useState<WaveBoard>(() => buildWave(shuffledPool, 0, seed));
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [wrongFlash, setWrongFlash] = useState<{ left: string; right: string } | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(35);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [waveTransitioning, setWaveTransitioning] = useState(false);
  const [lastNote, setLastNote] = useState<string>('點選左側人物與右側特徵進行配對連線！');

  const scoreRef = useRef(0);
  const matchedCountTotalRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // 收到約拿的海霧大泡泡干擾時，將右側卡片柔和洗牌（Fisher-Yates 均勻洗牌）
  useEffect(() => {
    if (
      incomingDisruption &&
      !incomingDisruption.blockedByShield &&
      incomingDisruption.kind === 'bubble_shuffle'
    ) {
      setWave((prev) => ({
        ...prev,
        rightItems: seededShuffle(prev.rightItems, Math.random),
      }));
    }
  }, [incomingDisruption]);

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
  const activeBuffLabel =
    doubleUntil > now
      ? '✨ 雙倍積分中'
      : harvestUntil > now
        ? '🌾 麥穗加分中'
        : null;

  const completePair = (pair: TraitLinkPair) => {
    const nextCombo = combo + 1;
    const isDouble = Date.now() < doubleUntil;
    const isHarvest = Date.now() < harvestUntil;
    const basePts = wave.mode === 'book' ? 120 : 95;
    const comboBonus = Math.min(80, nextCombo * 15);
    const earned = Math.round((basePts + comboBonus + (isHarvest ? 40 : 0)) * (isDouble ? 2 : 1));

    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;
    matchedCountTotalRef.current += 1;

    setScore(nextScore);
    setCombo(nextCombo);
    setEnergy((e) => Math.min(100, e + 22));
    setHighlightedId(null);

    const bookName = BIBLE_BOOKS_BY_ID[pair.bookId]?.name ?? '';
    setLastNote(`📖 ${pair.person}（${bookName}）：${pair.note}  +${earned} 分！`);
    partyAudio.playMatch(nextCombo);

    const nextMatched = Array.from(new Set([...matchedIds, pair.id]));
    setMatchedIds(nextMatched);
    setSelectedLeft(null);
    setSelectedRight(null);

    onProgress({
      score: nextScore,
      progress: Math.min(100, Math.round((matchedCountTotalRef.current / 16) * 100)),
      combo: nextCombo,
      booksExploredDelta: 1,
      exploredBookId: pair.bookId,
    });

    if (nextMatched.length >= PAIRS_PER_WAVE) {
      setWaveTransitioning(true);
      const tid = window.setTimeout(() => {
        setWave((prev) => buildWave(shuffledPool, prev.waveIndex + 1, seed));
        setMatchedIds([]);
        setSelectedLeft(null);
        setSelectedRight(null);
        setHighlightedId(null);
        setWaveTransitioning(false);
      }, 360);
      timersRef.current.push(tid);
    }
  };

  const evaluatePair = (leftId: string, rightId: string) => {
    if (waveTransitioning) return;
    if (leftId === rightId) {
      const found = wave.leftItems.find((item) => item.id === leftId);
      if (found) completePair(found);
      return;
    }

    partyAudio.playOops();
    setWrongFlash({ left: leftId, right: rightId });
    if (Date.now() >= harvestUntil) {
      setCombo(0);
    }
    setLastNote('差一點點！再觀察看看哪位聖經人物擁有這個特色～');
    const tid = window.setTimeout(() => {
      setWrongFlash(null);
      setSelectedLeft(null);
      setSelectedRight(null);
    }, 340);
    timersRef.current.push(tid);
  };

  const handleSelectLeft = (id: string) => {
    if (waveTransitioning || matchedIds.includes(id) || wrongFlash) return;
    partyAudio.playTap();
    if (selectedRight) {
      evaluatePair(id, selectedRight);
    } else {
      setSelectedLeft((prev) => (prev === id ? null : id));
    }
  };

  const handleSelectRight = (id: string) => {
    if (waveTransitioning || matchedIds.includes(id) || wrongFlash) return;
    partyAudio.playTap();
    if (selectedLeft) {
      evaluatePair(selectedLeft, id);
    } else {
      setSelectedRight((prev) => (prev === id ? null : id));
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || waveTransitioning) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    const remaining = wave.leftItems.filter((item) => !matchedIds.includes(item.id));

    if (skillType === 'eliminate' && remaining.length > 0) {
      onDismissDisruption();
      completePair(remaining[0]);
      setLastNote('🌊 分開紅海！自動完成 1 組配對並清除畫面干擾！');
    } else if ((skillType === 'reveal' || skillType === 'wisdom_hint') && remaining.length > 0) {
      setHighlightedId(remaining[0].id);
      setLastNote(`💡 智慧高亮：快將「${remaining[0].person}」與發光卡片連起來！`);
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setLastNote('✨ 接下來 8.5 秒每次連連看配對積分雙倍狂飆！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setLastNote('🌾 忠貞麥穗啟動！每次配對額外獲得麥穗加分，失誤也不斷連擊！');
    } else if (skillType === 'scroll_peek' || skillType === 'bubble_shuffle' || skillType === 'slow_time') {
      const bonus = 80;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.min(100, Math.round((matchedCountTotalRef.current / 16) * 100)),
        combo,
      });
      setLastNote(`✨ 發動專屬互動技！獲得 +${bonus} 衝刺分並向領先對手送出趣味互動！`);
    } else {
      setLastNote('🛡️ 彩虹方舟護盾展開！穩穩守護你的連擊節奏！');
    }
  };

  return (
    <div className="minigame-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">第 {wave.waveIndex + 1} 波</span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">
          🔥 {combo} 連擊{wave.mode === 'book' ? ' ・ 📖 經卷加倍波！' : ''}
        </span>
      </div>

      <div className="link-match-grid" aria-label="人物特徵連連看盤面">
        <div className="link-col">
          <div className="link-col-head">聖經人物</div>
          {wave.leftItems.map((item) => {
            const isMatched = matchedIds.includes(item.id);
            const isSelected = selectedLeft === item.id;
            const isWrong = wrongFlash?.left === item.id;
            const isHint = highlightedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={isMatched}
                className={`link-tile tile-person ${isSelected ? 'is-selected' : ''} ${
                  isMatched ? 'is-matched' : ''
                } ${isWrong ? 'is-wrong' : ''} ${isHint ? 'is-hint' : ''}`}
                onClick={() => handleSelectLeft(item.id)}
              >
                <span className="link-tile-icon">{item.icon}</span>
                <span className="link-tile-text">{item.person}</span>
              </button>
            );
          })}
        </div>

        <div className="link-col">
          <div className="link-col-head">
            {wave.mode === 'book' ? '對應精讀本卷目' : '人物特徵／代表事件'}
          </div>
          {wave.rightItems.map((item) => {
            const isMatched = matchedIds.includes(item.id);
            const isSelected = selectedRight === item.id;
            const isWrong = wrongFlash?.right === item.id;
            const isHint = highlightedId === item.id;
            const book = BIBLE_BOOKS_BY_ID[item.bookId];
            return (
              <button
                key={item.id}
                type="button"
                disabled={isMatched}
                className={`link-tile tile-trait ${isSelected ? 'is-selected' : ''} ${
                  isMatched ? 'is-matched' : ''
                } ${isWrong ? 'is-wrong' : ''} ${isHint ? 'is-hint' : ''}`}
                onClick={() => handleSelectRight(item.id)}
              >
                {wave.mode === 'book' ? (
                  <>
                    <span className="link-tile-text">《{book?.name ?? '聖經'}》</span>
                    <span className="link-tile-sub">{item.trait}</span>
                  </>
                ) : (
                  <span className="link-tile-text">{item.trait}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="study-nugget-bar" role="status" aria-live="polite">
        {lastNote}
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
