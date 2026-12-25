import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { BIBLE_BOOKS_BY_ID } from '../../data/bibleBooks';
import { BIBLE_MAP_LOCATIONS, BibleMapLocation } from '../../data/bibleMapLocations';
import { SkillEffectType } from '../../data/characters';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';
import { BibleMapBoardSvg } from './BibleMapBoardSvg';

const TOTAL_STOPS = 6;
const CANDIDATES_PER_ROUND = 6;
const MIN_PIN_DISTANCE = 86;

interface MapStopRound {
  target: BibleMapLocation;
  clueText: string;
  candidates: BibleMapLocation[];
}

function distSq(a: BibleMapLocation, b: BibleMapLocation): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** 挑出 1 個正確地標＋5 個在地圖上充分錯開（不重疊）的候選地標 */
function pickSpacedCandidates(
  target: BibleMapLocation,
  all: BibleMapLocation[],
  rng: () => number,
): BibleMapLocation[] {
  const chosen: BibleMapLocation[] = [target];
  const others = seededShuffle(
    all.filter((loc) => loc.id !== target.id),
    rng,
  );

  // 第一輪優先挑彼此間距 >= MIN_PIN_DISTANCE 的地標，確保手機點擊完全不打架
  for (const loc of others) {
    if (chosen.length >= CANDIDATES_PER_ROUND) break;
    const farEnough = chosen.every((c) => distSq(c, loc) >= MIN_PIN_DISTANCE * MIN_PIN_DISTANCE);
    if (farEnough) chosen.push(loc);
  }
  // 若不足 6 個再補滿其餘地標
  for (const loc of others) {
    if (chosen.length >= CANDIDATES_PER_ROUND) break;
    if (!chosen.some((c) => c.id === loc.id)) chosen.push(loc);
  }

  return chosen;
}

function buildMapJourney(seed: number): MapStopRound[] {
  const rng = createSeededRng(seed ^ 0x62c5);
  const pickedTargets = seededShuffle(BIBLE_MAP_LOCATIONS, rng).slice(0, TOTAL_STOPS);
  return pickedTargets.map((target) => ({
    target,
    clueText: target.clues[Math.floor(rng() * target.clues.length)] ?? target.clues[0],
    candidates: pickSpacedCandidates(target, BIBLE_MAP_LOCATIONS, rng),
  }));
}

export const BibleMapPinGame: React.FC<MiniGameComponentProps> = ({
  seed,
  remainingSec,
  myPlayer,
  players,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const rounds = useMemo(() => buildMapJourney(seed), [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [visitedRoute, setVisitedRoute] = useState<{ x: number; y: number }[]>([]);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [beaconTargetId, setBeaconTargetId] = useState<string | null>(null);
  const [solvedId, setSolvedId] = useState<string | null>(null);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [regionHintShown, setRegionHintShown] = useState(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);
  const [lockedForNext, setLockedForNext] = useState(false);
  const [finished, setFinished] = useState(false);
  const [banner, setBanner] = useState(
    '🧭 讀一讀聖經故事線索，直接在地圖上點出正確的聖經地標旗標！',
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

  const currentRound = rounds[roundIdx] ?? rounds[0];
  const now = Date.now();
  const activeBuffLabel =
    doubleUntil > now
      ? '✨ 探索 ×2'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : beaconTargetId
          ? '🧭 羅盤鎖定中'
          : null;

  const myPct = Math.round((completedCount / TOTAL_STOPS) * 100);

  const handleSelectLocation = (loc: BibleMapLocation) => {
    if (finished || lockedForNext || !currentRound) return;
    if (eliminatedIds.includes(loc.id)) return;

    const target = currentRound.target;
    if (loc.id === target.id) {
      const nextCombo = combo + 1;
      const isDouble = Date.now() < doubleUntil;
      const isHarvest = Date.now() < harvestUntil;
      const basePts = 145 + Math.min(85, nextCombo * 18) + (isHarvest ? 35 : 0);
      const earned = Math.round(basePts * (isDouble ? 2 : 1));
      const nextCompleted = completedCount + 1;
      const isAllDone = nextCompleted >= TOTAL_STOPS;
      const speedBonus = isAllDone
        ? Math.min(300, Math.max(0, remainingSecRef.current) * 8)
        : 0;

      const nextScore = scoreRef.current + earned + speedBonus;
      scoreRef.current = nextScore;

      setScore(nextScore);
      setCombo(nextCombo);
      setCompletedCount(nextCompleted);
      setSolvedId(loc.id);
      setWrongId(null);
      setVisitedRoute((prev) => [...prev, { x: target.x, y: target.y }]);
      setEnergy((e) => Math.min(100, e + 28));
      setLockedForNext(true);

      const bookName = BIBLE_BOOKS_BY_ID[target.bookId]?.name ?? '';
      if (isAllDone) {
        setFinished(true);
        partyAudio.playStarFanfare();
        setBanner(
          `🗺️ 6 站聖經古地全數探索完成！速度加碼 +${speedBonus} 分，總計 ${nextScore} 分！`,
        );
      } else {
        partyAudio.playMatch(nextCombo);
        setBanner(
          `✅ 找到了「${target.icon} ${target.name}」（《${bookName}》）！${target.studyNote}（+${earned} 分）`,
        );
      }

      onProgress({
        score: nextScore,
        progress: Math.round((nextCompleted / TOTAL_STOPS) * 100),
        combo: nextCombo,
        booksExploredDelta: 1,
        exploredBookId: target.bookId,
        finished: isAllDone,
      });

      if (!isAllDone) {
        schedule(() => {
          setRoundIdx((i) => i + 1);
          setEliminatedIds([]);
          setBeaconTargetId(null);
          setSolvedId(null);
          setWrongId(null);
          setRegionHintShown(false);
          setLockedForNext(false);
        }, 980);
      }
    } else {
      partyAudio.playOops();
      setWrongId(loc.id);
      setRegionHintShown(true);
      setEliminatedIds((prev) => Array.from(new Set([...prev, loc.id])));
      if (Date.now() >= harvestUntil) {
        setCombo(0);
      }
      setBanner(
        `🧭 「${loc.name}」不是這題的目的地喔！提示：往「${target.region}」方向找找看！`,
      );
      schedule(() => setWrongId(null), 420);
    }
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || finished || lockedForNext || !currentRound) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    const target = currentRound.target;

    if (skillType === 'eliminate') {
      onDismissDisruption();
      const wrongs = currentRound.candidates
        .filter((c) => c.id !== target.id && !eliminatedIds.includes(c.id))
        .slice(0, 2)
        .map((c) => c.id);
      setEliminatedIds((prev) => Array.from(new Set([...prev, ...wrongs])));
      setBanner('🌊 分開紅海！已清除地圖上 2 個錯誤地標與視線干擾！');
    } else if (skillType === 'reveal' || skillType === 'wisdom_hint') {
      setBeaconTargetId(target.id);
      setRegionHintShown(true);
      setBanner(`🔍 智慧羅盤啟動！已在「${target.region}」點亮金色目標光環！`);
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 黃金航程啟動！接下來 8.5 秒每次找到聖經地標分數 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗啟動！找對地標多拿麥穗分，點錯也不會斷連擊！');
    } else if (skillType === 'scroll_peek') {
      // 保羅地中海傳道主場加成！
      const bonus = 100;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      setBeaconTargetId(target.id);
      onProgress({
        score: scoreRef.current,
        progress: myPct,
        combo,
      });
      setBanner(`⛵ 保羅宣道航程主場加成！獲得 +${bonus} 分、標出目的地並向對手送出飛鴿書信！`);
    } else {
      const bonus = 90;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      setRegionHintShown(true);
      onProgress({
        score: scoreRef.current,
        progress: myPct,
        combo,
      });
      setBanner(`🧭 發動探索技能！獲得 +${bonus} 分並顯示方位提示「${target.region}」！`);
    }
  };

  return (
    <div className="minigame-stage bible-map-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      {/* 頂部 HUD */}
      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          🗺️ 第 {Math.min(TOTAL_STOPS, completedCount + (finished ? 0 : 1))}/{TOTAL_STOPS} 站
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">🔥 {combo} 連擊</span>
      </div>

      {/* 多人即時探索進度條 */}
      {players.length > 1 && (
        <div className="kart-track-card jigsaw-race-strip" aria-label="多人地圖探索賽道">
          <div className="kart-lanes">
            {players.slice(0, 6).map((p) => {
              const pct = p.id === myPlayer.id ? myPct : p.roundProgress;
              return (
                <div key={p.id} className={`kart-lane ${p.id === myPlayer.id ? 'is-me' : ''}`}>
                  <span className="kart-lane-name">{p.name}</span>
                  <div className="kart-lane-rail">
                    <div
                      className="kart-racer-marker"
                      style={{ left: `${Math.min(92, Math.max(4, pct))}%` }}
                    >
                      <CharacterAvatar characterId={p.characterId} size={26} />
                    </div>
                    <span className="kart-flag">{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 本站聖經故事任務卡 / 完賽慶祝條 */}
      {finished ? (
        <div className="party-card ark-complete-card">
          <div className="ark-complete-emoji">🗺️🧭✨</div>
          <h3>6 站聖經古地探索完成！</h3>
          <p>你已在地中海與聖經古地串起完整探索航線，累計獲得 {score} 分！</p>
          {players.some((p) => !p.isBot && p.id !== myPlayer.id && !p.roundMiniGameDone) && (
            <span className="mini-chip chip-teal">⏳ 等待其他夥伴抵達終點…</span>
          )}
        </div>
      ) : (
        currentRound && (
          <div className="map-clue-card">
            <div className="map-clue-head">
              <span className="mini-chip chip-gold">
                <Compass size={13} /> 任務線索・{currentRound.target.chapterRef}
              </span>
              {regionHintShown && (
                <span className="mini-chip chip-teal">
                  🧭 方位提示：{currentRound.target.region}
                </span>
              )}
            </div>
            <p className="map-clue-text">{currentRound.clueText}</p>
          </div>
        )
      )}

      {/* 地中海與聖經古地互動地圖 SVG */}
      <BibleMapBoardSvg
        candidates={currentRound?.candidates ?? []}
        visitedRoute={visitedRoute}
        eliminatedIds={eliminatedIds}
        beaconTargetId={beaconTargetId}
        solvedId={solvedId}
        wrongId={wrongId}
        disabled={finished || lockedForNext}
        onSelectLocation={handleSelectLocation}
      />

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
