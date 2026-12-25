import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import {
  ARK_ANIMALS,
  ARK_BLUEPRINT_STAGE_POOLS,
  ArkAnimal,
  ArkBlueprintQuestion,
} from '../../data/arkQuestions';
import { SkillEffectType } from '../../data/characters';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';
import { ArkVisualSvg } from './ArkVisualSvg';

type ArkStep =
  | {
      kind: 'blueprint';
      stepIndex: number; // 0..7
      partTitle: string;
      question: ArkBlueprintQuestion;
    }
  | {
      kind: 'boarding';
      stepIndex: number; // 0..7
      waveLabel: string;
      pairs: ArkAnimal[]; // 3 種動物（共 6 張登船卡）
      tiles: { tileId: string; animal: ArkAnimal }[];
    };

const TOTAL_STEPS = 8;

function buildArkJourney(seed: number): ArkStep[] {
  const rng = createSeededRng(seed ^ 0x51a7);
  const shuffledAnimals = seededShuffle(ARK_ANIMALS, rng);

  const pickQuestion = (stepNumber: number): { partTitle: string; q: ArkBlueprintQuestion } => {
    const pool = ARK_BLUEPRINT_STAGE_POOLS.find((p) => p.stepNumber === stepNumber)!;
    const chosen = pool.questions[Math.floor(rng() * pool.questions.length)] ?? pool.questions[0];
    return { partTitle: pool.partTitle, q: chosen };
  };

  const makeBoardingStep = (
    stepIndex: number,
    waveLabel: string,
    animals: ArkAnimal[],
  ): ArkStep => {
    const rawTiles = animals.flatMap((animal, i) => [
      { tileId: `${stepIndex}-${animal.id}-a-${i}`, animal },
      { tileId: `${stepIndex}-${animal.id}-b-${i}`, animal },
    ]);
    return {
      kind: 'boarding',
      stepIndex,
      waveLabel,
      pairs: animals,
      tiles: seededShuffle(rawTiles, rng),
    };
  };

  const s1 = pickQuestion(1);
  const s2 = pickQuestion(2);
  const s4 = pickQuestion(4);
  const s5 = pickQuestion(5);
  const s7 = pickQuestion(7);
  const s8 = pickQuestion(8);

  return [
    { kind: 'blueprint', stepIndex: 0, partTitle: s1.partTitle, question: s1.q },
    { kind: 'blueprint', stepIndex: 1, partTitle: s2.partTitle, question: s2.q },
    makeBoardingStep(2, '第 1 波・動物成對登船', shuffledAnimals.slice(0, 3)),
    { kind: 'blueprint', stepIndex: 3, partTitle: s4.partTitle, question: s4.q },
    { kind: 'blueprint', stepIndex: 4, partTitle: s5.partTitle, question: s5.q },
    makeBoardingStep(5, '第 2 波・更多夥伴成對登船', shuffledAnimals.slice(3, 6)),
    { kind: 'blueprint', stepIndex: 6, partTitle: s7.partTitle, question: s7.q },
    { kind: 'blueprint', stepIndex: 7, partTitle: s8.partTitle, question: s8.q },
  ];
}

export const ArkBuildersGame: React.FC<MiniGameComponentProps> = ({
  seed,
  remainingSec,
  myPlayer,
  players,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const steps = useMemo(() => buildArkJourney(seed), [seed]);

  const [stepIdx, setStepIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [boardedAnimals, setBoardedAnimals] = useState<ArkAnimal[]>([]);
  const [pulseKey, setPulseKey] = useState(0);

  // 藍圖題互動狀態
  const [eliminatedOptIndices, setEliminatedOptIndices] = useState<number[]>([]);
  const [hintCorrectIndex, setHintCorrectIndex] = useState<number | null>(null);
  const [wrongOptIndex, setWrongOptIndex] = useState<number | null>(null);

  // 動物成對登船狀態
  const [waveBoardedIds, setWaveBoardedIds] = useState<string[]>([]);
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [hintAnimalId, setHintAnimalId] = useState<string | null>(null);
  const [tileOrderShift, setTileOrderShift] = useState(0);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [finished, setFinished] = useState(false);
  const [lockInput, setLockInput] = useState(false);
  const [banner, setBanner] = useState(
    '🔨 依照上帝給挪亞的藍圖，同心選對建材並迎接動物成對登船！',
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

  // 收到約拿海霧泡泡干擾時，輕微重排動物登船卡位置
  useEffect(() => {
    if (
      incomingDisruption &&
      !incomingDisruption.blockedByShield &&
      incomingDisruption.kind === 'bubble_shuffle'
    ) {
      setTileOrderShift((n) => n + 1);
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

  const currentStep = steps[stepIdx];
  const now = Date.now();
  const activeBuffLabel =
    doubleUntil > now
      ? '✨ 雙倍施工分'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : null;

  // 多人同心協力方舟平均進度
  const myPct = Math.round((completedSteps / TOTAL_STEPS) * 100);
  const teamProgressPct = useMemo(() => {
    if (players.length <= 1) return myPct;
    const sum = players.reduce(
      (acc, p) => acc + (p.id === myPlayer.id ? myPct : p.roundProgress),
      0,
    );
    return Math.min(100, Math.round(sum / players.length));
  }, [players, myPlayer.id, myPct]);

  const advanceToNextStep = (
    nextCompleted: number,
    nextScore: number,
    nextCombo: number,
    booksDelta = 0,
    exploredBookId?: string,
  ) => {
    setCompletedSteps(nextCompleted);
    setPulseKey((k) => k + 1);
    setEliminatedOptIndices([]);
    setHintCorrectIndex(null);
    setWrongOptIndex(null);
    setWaveBoardedIds([]);
    setSelectedTileId(null);
    setHintAnimalId(null);

    if (nextCompleted >= TOTAL_STEPS) {
      const speedBonus = Math.min(320, Math.max(0, remainingSecRef.current) * 8);
      const finalScore = nextScore + speedBonus;
      scoreRef.current = finalScore;
      setScore(finalScore);
      setFinished(true);
      partyAudio.playStarFanfare();
      setBanner(
        `🌈 方舟大功告成！七色彩虹升起，速度加碼 +${speedBonus} 分，總計 ${finalScore} 分！`,
      );
      onProgress({
        score: finalScore,
        progress: 100,
        combo: nextCombo,
        booksExploredDelta: booksDelta,
        exploredBookId,
        finished: true,
      });
      return;
    }

    onProgress({
      score: nextScore,
      progress: Math.round((nextCompleted / TOTAL_STEPS) * 100),
      combo: nextCombo,
      booksExploredDelta: booksDelta,
      exploredBookId,
    });

    setLockInput(true);
    schedule(() => {
      setStepIdx(nextCompleted);
      setLockInput(false);
    }, 520);
  };

  const handleSelectBlueprintOption = (optIndex: number) => {
    if (finished || lockInput || !currentStep || currentStep.kind !== 'blueprint') return;
    if (eliminatedOptIndices.includes(optIndex)) return;

    const q = currentStep.question;
    if (optIndex === q.correctIndex) {
      const nextCombo = combo + 1;
      const isDouble = Date.now() < doubleUntil;
      const isHarvest = Date.now() < harvestUntil;
      const basePts = 135 + Math.min(80, nextCombo * 16) + (isHarvest ? 35 : 0);
      const earned = Math.round(basePts * (isDouble ? 2 : 1));
      const nextScore = scoreRef.current + earned;
      scoreRef.current = nextScore;

      setScore(nextScore);
      setCombo(nextCombo);
      setEnergy((e) => Math.min(100, e + 28));
      partyAudio.playMatch(nextCombo);
      setBanner(`🔨 施工完成！📖 ${q.studyRef}：${q.studyNote}（+${earned} 分）`);

      advanceToNextStep(completedSteps + 1, nextScore, nextCombo, 1, q.bookId);
    } else {
      partyAudio.playOops();
      setWrongOptIndex(optIndex);
      if (Date.now() >= harvestUntil) {
        setCombo(0);
      }
      setBanner('🪵 這個材料不太對喔！再看一次上帝的方舟藍圖提示～');
      schedule(() => setWrongOptIndex(null), 420);
    }
  };

  const boardAnimalPair = (animal: ArkAnimal) => {
    if (!currentStep || currentStep.kind !== 'boarding') return;
    const nextWaveBoarded = Array.from(new Set([...waveBoardedIds, animal.id]));
    const nextCombo = combo + 1;
    const isDouble = Date.now() < doubleUntil;
    const isHarvest = Date.now() < harvestUntil;
    const earned = Math.round((75 + Math.min(45, nextCombo * 10) + (isHarvest ? 25 : 0)) * (isDouble ? 2 : 1));

    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;

    setScore(nextScore);
    setCombo(nextCombo);
    setEnergy((e) => Math.min(100, e + 16));
    setWaveBoardedIds(nextWaveBoarded);
    setBoardedAnimals((prev) =>
      prev.some((a) => a.id === animal.id) ? prev : [...prev, animal],
    );
    setSelectedTileId(null);
    setHintAnimalId(null);
    setPulseKey((k) => k + 1);
    partyAudio.playMatch(nextCombo);

    if (nextWaveBoarded.length >= currentStep.pairs.length) {
      setBanner(`🐾 本波動物全部成對登船！+${earned} 分，繼續下一階段建造！`);
      advanceToNextStep(completedSteps + 1, nextScore, nextCombo, 1, 'gen');
    } else {
      setBanner(
        `🐾 ${animal.icon} ${animal.name} 成對平安登船！（+${earned} 分，還剩 ${
          currentStep.pairs.length - nextWaveBoarded.length
        } 對）`,
      );
      onProgress({
        score: nextScore,
        progress: Math.min(
          99,
          Math.round(
            ((completedSteps + nextWaveBoarded.length / currentStep.pairs.length) / TOTAL_STEPS) *
              100,
          ),
        ),
        combo: nextCombo,
      });
    }
  };

  const handleTapAnimalTile = (tileId: string, animal: ArkAnimal) => {
    if (finished || lockInput || !currentStep || currentStep.kind !== 'boarding') return;
    if (waveBoardedIds.includes(animal.id)) return;

    partyAudio.playTap();

    if (!selectedTileId) {
      setSelectedTileId(tileId);
      return;
    }

    if (selectedTileId === tileId) {
      setSelectedTileId(null);
      return;
    }

    const firstTile = currentStep.tiles.find((t) => t.tileId === selectedTileId);
    if (firstTile && firstTile.animal.id === animal.id) {
      boardAnimalPair(animal);
    } else {
      partyAudio.playOops();
      if (Date.now() >= harvestUntil) {
        setCombo(0);
      }
      setSelectedTileId(tileId);
      setBanner('🐾 要點選「兩隻相同的動物」才能一起手牽手登船喔！');
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || finished || lockInput || !currentStep) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate') {
      onDismissDisruption();
      if (currentStep.kind === 'blueprint') {
        const wrongs = [0, 1, 2, 3].filter((idx) => idx !== currentStep.question.correctIndex);
        setEliminatedOptIndices(wrongs.slice(0, 2));
        setBanner('🌊 分開紅海！已幫你清掉 2 個錯誤材料與視線干擾！');
      } else {
        const nextAnimal = currentStep.pairs.find((a) => !waveBoardedIds.includes(a.id));
        if (nextAnimal) {
          boardAnimalPair(nextAnimal);
          setBanner(`🌊 分開紅海開道！${nextAnimal.icon} ${nextAnimal.name} 直接成對登船！`);
        }
      }
    } else if (skillType === 'shield') {
      // 挪亞主場專屬總工程師加成！
      const bonus = 110;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      if (currentStep.kind === 'blueprint') {
        setHintCorrectIndex(currentStep.question.correctIndex);
      }
      onProgress({
        score: scoreRef.current,
        progress: Math.round((completedSteps / TOTAL_STEPS) * 100),
        combo,
      });
      setBanner(`🛡️ 挪亞主場方舟庇護！展開護盾、標出正確藍圖並獲得 +${bonus} 工程加成！`);
    } else if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      if (currentStep.kind === 'blueprint') {
        setHintCorrectIndex(currentStep.question.correctIndex);
        setBanner('🔍 智慧明燈亮起！已用金色外框標出正確的方舟藍圖選項！');
      } else {
        const nextAnimal = currentStep.pairs.find((a) => !waveBoardedIds.includes(a.id));
        if (nextAnimal) {
          setHintAnimalId(nextAnimal.id);
          setBanner(`🔍 洞察明燈！快點選發光的兩隻 ${nextAnimal.icon} ${nextAnimal.name} 登船！`);
        }
      }
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 接下來 8.5 秒每次施工與動物登船，分數直接 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗啟動！施工額外加分，且點錯也不會斷連擊！');
    } else {
      const boost = 90;
      scoreRef.current += boost;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.round((completedSteps / TOTAL_STEPS) * 100),
        combo,
      });
      setBanner(`✨ 發動角色協力技！方舟工坊獲得 +${boost} 分並向對手送出趣味干擾！`);
    }
  };

  // 若受海霧泡泡干擾，輕微旋轉登船卡順序
  const displayedBoardingTiles = useMemo(() => {
    if (!currentStep || currentStep.kind !== 'boarding') return [];
    const shift = tileOrderShift % currentStep.tiles.length;
    if (shift === 0) return currentStep.tiles;
    return [...currentStep.tiles.slice(shift), ...currentStep.tiles.slice(0, shift)];
  }, [currentStep, tileOrderShift]);

  return (
    <div className="minigame-stage ark-builders-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      {/* 頂部 HUD */}
      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          ⛵ 階段 {Math.min(TOTAL_STEPS, completedSteps + (finished ? 0 : 1))}/{TOTAL_STEPS}
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">🔥 {combo} 連擊</span>
      </div>

      {/* 多人「同心協力」總進度條 */}
      {players.length > 1 && (
        <div className="ark-team-strip" aria-label="全隊同心建方舟進度">
          <div className="ark-team-head">
            <strong>🤝 全員同心建方舟進度</strong>
            <span>{teamProgressPct}%</span>
          </div>
          <div className="ark-team-track">
            <div className="ark-team-fill" style={{ width: `${teamProgressPct}%` }} />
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

      {/* 即時漸進式建造方舟 SVG 舞台 */}
      <ArkVisualSvg
        completedSteps={completedSteps}
        boardedAnimals={boardedAnimals}
        pulseKey={pulseKey}
      />

      <div className="study-nugget-bar" role="status" aria-live="polite">
        {banner}
      </div>

      {/* 主互動操作區：藍圖施工題 / 動物雙雙登船 / 完工慶典 */}
      {finished ? (
        <div className="party-card ark-complete-card">
          <div className="ark-complete-emoji">⛵🌈🕊️</div>
          <h3>方舟建造大功告成！</h3>
          <p>
            你已依照《精讀本聖經・創世記》6～9 章完成所有建造步驟，並迎接 {boardedAnimals.length}{' '}
            對可愛動物與挪亞一家 8 人平安啟航！
          </p>
          {players.some((p) => !p.isBot && p.id !== myPlayer.id && !p.roundMiniGameDone) && (
            <span className="mini-chip chip-teal">⏳ 等待其他夥伴敲下最後一塊木板…</span>
          )}
        </div>
      ) : currentStep?.kind === 'blueprint' ? (
        <div className="ark-task-card">
          <div className="ark-task-head">
            <span className="mini-chip chip-gold">📐 {currentStep.question.stageTag}</span>
            <strong>建造目標：{currentStep.partTitle}</strong>
          </div>
          <p className="ark-question-prompt">{currentStep.question.prompt}</p>
          <div className="ark-blueprint-grid">
            {currentStep.question.options.map((opt, idx) => {
              const isEliminated = eliminatedOptIndices.includes(idx);
              const isHint = hintCorrectIndex === idx;
              const isWrong = wrongOptIndex === idx;
              return (
                <button
                  key={`${currentStep.question.id}-${idx}`}
                  type="button"
                  disabled={isEliminated || lockInput}
                  className={`ark-crate-btn ${isEliminated ? 'is-eliminated' : ''} ${
                    isHint ? 'is-hinted' : ''
                  } ${isWrong ? 'is-wrong' : ''}`}
                  onClick={() => handleSelectBlueprintOption(idx)}
                >
                  <span className="ark-crate-icon">{opt.icon}</span>
                  <span className="ark-crate-label">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : currentStep?.kind === 'boarding' ? (
        <div className="ark-task-card is-boarding">
          <div className="ark-task-head">
            <span className="mini-chip chip-green">🐾 {currentStep.waveLabel}</span>
            <strong>點選「兩隻相同的動物」送牠們成對登船！</strong>
          </div>
          <div className="ark-ramp-grid" aria-label="動物成對登船區">
            {displayedBoardingTiles.map((tile) => {
              const isBoarded = waveBoardedIds.includes(tile.animal.id);
              const isSelected = selectedTileId === tile.tileId;
              const isHinted = hintAnimalId === tile.animal.id && !isBoarded;
              return (
                <button
                  key={tile.tileId}
                  type="button"
                  disabled={isBoarded || lockInput}
                  className={`ark-animal-tile ${isBoarded ? 'is-boarded' : ''} ${
                    isSelected ? 'is-selected' : ''
                  } ${isHinted ? 'is-hinted' : ''}`}
                  onClick={() => handleTapAnimalTile(tile.tileId, tile.animal)}
                >
                  <span className="ark-animal-emoji">{tile.animal.icon}</span>
                  <strong>{isBoarded ? '✓ 已登船' : tile.animal.name}</strong>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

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
