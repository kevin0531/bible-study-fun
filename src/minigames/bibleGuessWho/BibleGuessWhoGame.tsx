import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { BIBLE_BOOKS_BY_ID } from '../../data/bibleBooks';
import { SkillEffectType } from '../../data/characters';
import {
  GUESS_WHO_QUESTIONS,
  GUESS_WHO_ROSTER,
  GuessWhoPerson,
  GuessWhoTraitKey,
} from '../../data/traitQuestions';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const TOTAL_ROUNDS = 3;

export const BibleGuessWhoGame: React.FC<MiniGameComponentProps> = ({
  seed,
  myPlayer,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const targets = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x92d1);
    return seededShuffle(GUESS_WHO_ROSTER, rng).slice(0, TOTAL_ROUNDS);
  }, [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [askedKeys, setAskedKeys] = useState<Array<{ key: GuessWhoTraitKey; yes: boolean }>>([]);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleNext, setDoubleNext] = useState(false);
  const [banner, setBanner] = useState<string>('點擊下方特徵問題，把不符合條件的人物卡片翻蓋排除！');
  const [revealWinner, setRevealWinner] = useState<GuessWhoPerson | null>(null);

  const scoreRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const target = targets[roundIdx] ?? targets[0];

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const handleAskTrait = (key: GuessWhoTraitKey, isFreeSkill = false) => {
    if (revealWinner) return;
    if (askedKeys.some((item) => item.key === key)) return;

    const answerIsYes = target.flags[key];
    partyAudio.playFlip();

    const newlyEliminated = GUESS_WHO_ROSTER.filter(
      (person) => person.flags[key] !== answerIsYes,
    ).map((p) => p.id);

    setAskedKeys((prev) => [...prev, { key, yes: answerIsYes }]);
    setEliminatedIds((prev) => Array.from(new Set([...prev, ...newlyEliminated])));
    if (!isFreeSkill) {
      setEnergy((e) => Math.min(100, e + 18));
    }

    const q = GUESS_WHO_QUESTIONS.find((item) => item.key === key);
    setBanner(
      `${q?.icon ?? '💡'} 「${q?.shortTag}」→ ${
        answerIsYes ? '✅ 是的！' : '❌ 不是喔！'
      } 已自動翻蓋排除不符合的人物！`,
    );
  };

  const handleGuessPerson = (person: GuessWhoPerson) => {
    if (revealWinner || eliminatedIds.includes(person.id)) return;

    if (person.id === target.id) {
      const askPenalty = Math.max(0, askedKeys.length - 1) * 35;
      const base = Math.max(140, 340 - askPenalty);
      const earned = doubleNext ? base * 2 : base;
      const nextScore = scoreRef.current + earned;
      scoreRef.current = nextScore;
      const nextCombo = combo + 1;

      setScore(nextScore);
      setCombo(nextCombo);
      setDoubleNext(false);
      setEnergy((e) => Math.min(100, e + 35));
      setRevealWinner(person);
      partyAudio.playStarFanfare();

      const bookName = BIBLE_BOOKS_BY_ID[person.bookId]?.name ?? '';
      setBanner(`🎉 猜中了！神秘人物是「${person.name}」（《${bookName}》）+${earned} 分！`);

      const finished = roundIdx + 1 >= TOTAL_ROUNDS;
      onProgress({
        score: nextScore,
        progress: Math.round(((roundIdx + 1) / TOTAL_ROUNDS) * 100),
        combo: nextCombo,
        booksExploredDelta: 1,
        exploredBookId: person.bookId,
        finished,
      });

      if (!finished) {
        const tid = window.setTimeout(() => {
          setRoundIdx((r) => r + 1);
          setAskedKeys([]);
          setEliminatedIds([]);
          setRevealWinner(null);
          setBanner('下一位神秘聖經人物藏好了！點擊特徵提問開始翻牌推理～');
        }, 1600);
        timersRef.current.push(tid);
      }
    } else {
      partyAudio.playOops();
      setEliminatedIds((prev) => Array.from(new Set([...prev, person.id])));
      setCombo(0);
      setBanner(`不是 ${person.name} 喔！已先幫你翻蓋排除，再問問特徵線索吧～`);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || revealWinner) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate') {
      onDismissDisruption();
      const wrongCandidates = GUESS_WHO_ROSTER.filter(
        (p) => p.id !== target.id && !eliminatedIds.includes(p.id),
      ).slice(0, 3);
      setEliminatedIds((prev) => Array.from(new Set([...prev, ...wrongCandidates.map((c) => c.id)])));
      setBanner(`🌊 分開紅海！立刻幫你翻蓋排除 ${wrongCandidates.length} 位非目標人物！`);
    } else if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      const unused = GUESS_WHO_QUESTIONS.find((q) => !askedKeys.some((a) => a.key === q.key));
      if (unused) {
        handleAskTrait(unused.key, true);
      }
    } else if (skillType === 'double_score' || skillType === 'net_frenzy' || skillType === 'combo_harvest') {
      setDoubleNext(true);
      setBanner('✨ 黃金祝福啟動！本題猜中神秘人物積分直接 ×2！');
    } else {
      const bonus = 70;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      onProgress({
        score: scoreRef.current,
        progress: Math.round((roundIdx / TOTAL_ROUNDS) * 100),
        combo,
      });
      setBanner(`✨ 發動角色考查班互動技！額外獲得 +${bonus} 星光分！`);
    }
  };

  return (
    <div className="minigame-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          神秘人物 第 {roundIdx + 1}/{TOTAL_ROUNDS} 題
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">
          剩餘候選：{GUESS_WHO_ROSTER.length - eliminatedIds.length} 人
        </span>
      </div>

      <div className="study-nugget-bar" role="status" aria-live="polite">
        {banner}
      </div>

      {/* 12 張聖經人物翻牌板 */}
      <div className="guess-who-grid" aria-label="12 位聖經人物推理翻牌板">
        {GUESS_WHO_ROSTER.map((person) => {
          const isFlipped = eliminatedIds.includes(person.id);
          const isWinner = revealWinner?.id === person.id;
          return (
            <button
              key={person.id}
              type="button"
              disabled={isFlipped || Boolean(revealWinner)}
              className={`guess-card ${isFlipped ? 'is-flipped' : ''} ${
                isWinner ? 'is-winner' : ''
              }`}
              onClick={() => handleGuessPerson(person)}
            >
              {isFlipped ? (
                <div className="guess-card-back">
                  <span>已排除</span>
                </div>
              ) : (
                <div className="guess-card-front">
                  {person.characterId ? (
                    <CharacterAvatar characterId={person.characterId} size={46} />
                  ) : (
                    <div
                      className="npc-avatar-circle"
                      style={{ backgroundColor: `${person.accent}22`, borderColor: person.accent }}
                    >
                      {person.emoji}
                    </div>
                  )}
                  <strong>{person.name}</strong>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 7 個特徵篩選提問按鈕 */}
      <div className="trait-ask-panel">
        <span className="trait-ask-title">點選特徵線索提問（自動翻蓋不符人物，點擊上方頭像直接猜答案）：</span>
        <div className="trait-ask-chips">
          {GUESS_WHO_QUESTIONS.map((q) => {
            const asked = askedKeys.find((a) => a.key === q.key);
            return (
              <button
                key={q.key}
                type="button"
                disabled={Boolean(asked) || Boolean(revealWinner)}
                className={`trait-chip ${
                  asked ? (asked.yes ? 'chip-yes' : 'chip-no') : ''
                }`}
                onClick={() => handleAskTrait(q.key)}
              >
                <span>{q.icon}</span>
                <span>{q.shortTag}</span>
                {asked && <strong>{asked.yes ? '是' : '否'}</strong>}
              </button>
            );
          })}
        </div>
      </div>

      <SkillBar
        characterId={myPlayer.characterId}
        energy={energy}
        shieldCharges={myPlayer.shieldCharges}
        activeBuffLabel={doubleNext ? '✨ 本題 ×2' : null}
        onCast={handleCastSkill}
      />
    </div>
  );
};
