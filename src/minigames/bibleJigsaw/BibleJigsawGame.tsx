import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Eye, Hash } from 'lucide-react';
import { createSeededRng, seededShuffle } from '../../board/boardEngine';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { SkillEffectType } from '../../data/characters';
import { JIGSAW_PUZZLES, JW_TSL_URL } from '../../data/jigsawPuzzles';
import { partyAudio } from '../../utils/audio';
import { DisruptionOverlay } from '../shared/DisruptionOverlay';
import { SkillBar } from '../shared/SkillBar';
import type { MiniGameComponentProps } from '../types';

const GRID_SIZE = 5;
const TOTAL_TILES = GRID_SIZE * GRID_SIZE; // 25 塊

/**
 * 產生保證打亂（無任何格預先在原位）的 5×5 初始拼圖排列，確保同房間玩家起跑線完全公平！
 */
function buildScrambledBoard(seed: number): number[] {
  const rng = createSeededRng(seed ^ 0x9e37);
  const indices = Array.from({ length: TOTAL_TILES }, (_, i) => i);
  const arr = seededShuffle(indices, rng);

  // 若剛好有固定點（arr[i] === i），跟鄰近格對調，確保開局 0/25 乾淨起跑
  for (let i = 0; i < TOTAL_TILES; i++) {
    if (arr[i] === i) {
      const swapWith = (i + 1) % TOTAL_TILES;
      [arr[i], arr[swapWith]] = [arr[swapWith], arr[i]];
    }
  }
  return arr;
}

function countLocked(board: number[]): number {
  let c = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === i) c += 1;
  }
  return c;
}

export const BibleJigsawGame: React.FC<MiniGameComponentProps> = ({
  seed,
  remainingSec,
  myPlayer,
  players,
  incomingDisruption,
  onDismissDisruption,
  onProgress,
  onTriggerSkill,
}) => {
  const puzzle = useMemo(() => {
    const rng = createSeededRng(seed ^ 0x3c1f);
    const idx = Math.floor(rng() * JIGSAW_PUZZLES.length);
    return JIGSAW_PUZZLES[idx] ?? JIGSAW_PUZZLES[0];
  }, [seed]);

  const [board, setBoard] = useState<number[]>(() => buildScrambledBoard(seed));
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [justLockedSlots, setJustLockedSlots] = useState<number[]>([]);
  const [showPeekOverlay, setShowPeekOverlay] = useState(false);
  const [numbersUntil, setNumbersUntil] = useState(0);
  const [doubleUntil, setDoubleUntil] = useState(0);
  const [harvestUntil, setHarvestUntil] = useState(0);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [moves, setMoves] = useState(0);
  const [energy, setEnergy] = useState(40);
  const [finished, setFinished] = useState(false);
  const [banner, setBanner] = useState(
    `🧩 點選任意兩塊交換位置！拼到正確格子會自動發光鎖定，一起拼出「${puzzle.title}」！`,
  );

  const scoreRef = useRef(0);
  const remainingSecRef = useRef(remainingSec);
  remainingSecRef.current = remainingSec;
  const timersRef = useRef<number[]>([]);
  const peekTimerRef = useRef<number | null>(null);

  const schedule = (fn: () => void, ms: number) => {
    const tid = window.setTimeout(fn, ms);
    timersRef.current.push(tid);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      if (peekTimerRef.current !== null) {
        window.clearTimeout(peekTimerRef.current);
        peekTimerRef.current = null;
      }
    };
  }, []);

  // Buff 到期後準時清除 UI 標籤
  useEffect(() => {
    const nextExpiry = [doubleUntil, harvestUntil, numbersUntil]
      .filter((ts) => ts > Date.now())
      .sort((a, b) => a - b)[0];
    if (!nextExpiry) return;
    const t = window.setTimeout(() => {
      const nowTs = Date.now();
      if (doubleUntil && doubleUntil <= nowTs) setDoubleUntil(0);
      if (harvestUntil && harvestUntil <= nowTs) setHarvestUntil(0);
      if (numbersUntil && numbersUntil <= nowTs) setNumbersUntil(0);
    }, Math.max(60, nextExpiry - Date.now() + 30));
    return () => window.clearTimeout(t);
  }, [doubleUntil, harvestUntil, numbersUntil]);

  // 收到約拿海霧泡泡干擾時，只輕輕對調 2 塊「尚未鎖定」的拼圖（絕不破壞已歸位拼圖！）
  useEffect(() => {
    if (
      incomingDisruption &&
      !incomingDisruption.blockedByShield &&
      incomingDisruption.kind === 'bubble_shuffle' &&
      !finished
    ) {
      setBoard((prev) => {
        const unlocked = prev
          .map((tile, slot) => (tile !== slot ? slot : -1))
          .filter((slot) => slot >= 0);
        if (unlocked.length < 2) return prev;
        const copy = [...prev];
        const a = unlocked[0];
        const b = unlocked[unlocked.length - 1];
        [copy[a], copy[b]] = [copy[b], copy[a]];
        return copy;
      });
      setSelectedSlot(null);
    }
  }, [incomingDisruption, finished]);

  const lockedCount = useMemo(() => countLocked(board), [board]);
  const myPct = Math.round((lockedCount / TOTAL_TILES) * 100);
  const now = Date.now();
  const showNumbers = numbersUntil > now;
  const activeBuffLabel = showNumbers
    ? '🔢 格號提示中'
    : doubleUntil > now
      ? '✨ 歸位 ×2'
      : harvestUntil > now
        ? '🌾 麥穗保護中'
        : null;

  const applyBoardUpdate = (
    nextBoard: number[],
    newlyLocked: number[],
    extraPoints = 0,
    customMessage?: string,
  ) => {
    const totalLocked = countLocked(nextBoard);
    const isComplete = totalLocked >= TOTAL_TILES;
    const isDouble = Date.now() < doubleUntil;
    const isHarvest = Date.now() < harvestUntil;

    let nextCombo = combo;
    let earned = extraPoints;

    if (newlyLocked.length > 0) {
      nextCombo = combo + newlyLocked.length;
      const doubleSnapBonus = newlyLocked.length >= 2 ? 45 : 0;
      const base =
        newlyLocked.length * (58 + Math.min(48, nextCombo * 7) + (isHarvest ? 25 : 0)) +
        doubleSnapBonus;
      earned += Math.round(base * (isDouble ? 2 : 1));
      setEnergy((e) => Math.min(100, e + newlyLocked.length * 14));
      setJustLockedSlots(newlyLocked);
      schedule(() => setJustLockedSlots([]), 420);
      partyAudio.playMatch(nextCombo);
    } else if (extraPoints === 0) {
      partyAudio.playTap();
      if (Date.now() >= harvestUntil) {
        nextCombo = 0;
      }
    }

    let speedBonus = 0;
    if (isComplete) {
      speedBonus = Math.min(360, Math.max(0, remainingSecRef.current) * 6);
      earned += speedBonus + 180;
      setFinished(true);
      partyAudio.playStarFanfare();
    }

    const nextScore = scoreRef.current + earned;
    scoreRef.current = nextScore;
    setBoard(nextBoard);
    setScore(nextScore);
    setCombo(nextCombo);

    if (isComplete) {
      setBanner(
        `🎉 25/25 完美拼出「${puzzle.title}」！速度加碼 +${speedBonus} 分，總計 ${nextScore} 分！`,
      );
    } else if (customMessage) {
      setBanner(customMessage);
    } else if (newlyLocked.length >= 2) {
      setBanner(`⚡ 雙重歸位！一次鎖定 ${newlyLocked.length} 塊拼圖（+${earned} 分）！`);
    } else if (newlyLocked.length === 1) {
      setBanner(
        `✅ 拼圖歸位鎖定！目前完成 ${totalLocked}/${TOTAL_TILES} 塊（+${earned} 分）`,
      );
    }

    onProgress({
      score: nextScore,
      progress: Math.round((totalLocked / TOTAL_TILES) * 100),
      combo: nextCombo,
      booksExploredDelta: isComplete ? 2 : newlyLocked.length > 0 ? 1 : 0,
      exploredBookId: isComplete ? puzzle.bookId : undefined,
      finished: isComplete,
    });
  };

  /** 自動將最多 count 塊尚未歸位的拼圖直接歸位鎖定（角色技能用） */
  const autoSnapUnlockedTiles = (count: number, extraPts: number, skillLabel: string) => {
    const nextBoard = [...board];
    const snapped: number[] = [];

    for (let step = 0; step < count; step++) {
      const targetSlot = nextBoard.findIndex((tile, slot) => tile !== slot);
      if (targetSlot < 0) break;
      const currentPosOfNeededTile = nextBoard.indexOf(targetSlot);
      if (currentPosOfNeededTile < 0) break;
      [nextBoard[targetSlot], nextBoard[currentPosOfNeededTile]] = [
        nextBoard[currentPosOfNeededTile],
        nextBoard[targetSlot],
      ];
      if (!snapped.includes(targetSlot)) snapped.push(targetSlot);
      if (
        nextBoard[currentPosOfNeededTile] === currentPosOfNeededTile &&
        !snapped.includes(currentPosOfNeededTile)
      ) {
        snapped.push(currentPosOfNeededTile);
      }
    }

    setSelectedSlot(null);
    applyBoardUpdate(nextBoard, snapped, extraPts, skillLabel);
  };

  const handleTileTap = (slotIndex: number) => {
    if (finished) return;
    // 已歸位鎖定的拼圖不能再移動，保護進度不誤觸
    if (board[slotIndex] === slotIndex) return;

    if (selectedSlot === null) {
      partyAudio.playTap();
      setSelectedSlot(slotIndex);
      return;
    }

    if (selectedSlot === slotIndex) {
      setSelectedSlot(null);
      return;
    }

    const nextBoard = [...board];
    [nextBoard[selectedSlot], nextBoard[slotIndex]] = [
      nextBoard[slotIndex],
      nextBoard[selectedSlot],
    ];

    const newlyLocked: number[] = [];
    if (nextBoard[selectedSlot] === selectedSlot) newlyLocked.push(selectedSlot);
    if (nextBoard[slotIndex] === slotIndex) newlyLocked.push(slotIndex);

    setMoves((m) => m + 1);
    setSelectedSlot(null);
    applyBoardUpdate(nextBoard, newlyLocked);
  };

  const handlePeekOriginal = () => {
    partyAudio.playFlip();
    setShowPeekOverlay(true);
    if (peekTimerRef.current !== null) window.clearTimeout(peekTimerRef.current);
    peekTimerRef.current = window.setTimeout(() => {
      setShowPeekOverlay(false);
      peekTimerRef.current = null;
    }, 2200);
  };

  const handleCastSkill = (skillType: SkillEffectType) => {
    if (energy < 100 || finished) return;
    setEnergy(0);
    partyAudio.playSkillHarp();
    onTriggerSkill(skillType);

    if (skillType === 'eliminate' || skillType === 'reveal') {
      onDismissDisruption();
      autoSnapUnlockedTiles(2, 40, '🌊 洞察歸位！自動幫你將 2 塊拼圖精準歸位鎖定並清除干擾！');
    } else if (skillType === 'wisdom_hint') {
      setNumbersUntil(Date.now() + 9000);
      setBanner('💡 智慧明燈！9 秒內顯示每塊拼圖的正確格號（1～25），快對照歸位！');
    } else if (skillType === 'double_score' || skillType === 'net_frenzy') {
      setDoubleUntil(Date.now() + 8500);
      setBanner('✨ 黃金拼圖時刻！接下來 8.5 秒每次歸位鎖定分數 ×2！');
    } else if (skillType === 'combo_harvest') {
      setHarvestUntil(Date.now() + 10000);
      setBanner('🌾 忠貞麥穗啟動！歸位額外加分，對調未歸位也不斷連擊！');
    } else if (skillType === 'shield') {
      autoSnapUnlockedTiles(1, 70, '🛡️ 彩虹方舟庇護！展開護盾並自動歸位 1 塊拼圖！');
    } else {
      autoSnapUnlockedTiles(
        1,
        90,
        '✨ 發動角色互動技！自動歸位 1 塊拼圖（+90 衝刺分）並向對手送出趣味干擾！',
      );
    }
  };

  return (
    <div className="minigame-stage jigsaw-stage">
      <DisruptionOverlay disruption={incomingDisruption} onDismiss={onDismissDisruption} />

      {/* 頂部 HUD */}
      <div className="stage-hud-row">
        <span className="hud-pill pill-ink">
          🧩 {lockedCount}/{TOTAL_TILES} 塊（{myPct}%）
        </span>
        <span className="hud-pill pill-amber">⭐ {score} 分</span>
        <span className="hud-pill pill-green">
          🔥 {combo} 連擊・{moves} 步
        </span>
      </div>

      {/* 多人即時拼圖競速條 */}
      {players.length > 1 && (
        <div className="kart-track-card jigsaw-race-strip" aria-label="多人 5×5 拼圖進度比賽">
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

      {/* 題目資訊與原圖參考列 */}
      <div className="jigsaw-preview-bar">
        <button
          type="button"
          className="jigsaw-thumb-btn"
          onClick={handlePeekOriginal}
          aria-label="點此放大參考原圖 2 秒"
          title="點此放大參考原圖"
        >
          <img src={puzzle.imageUrl} alt={puzzle.title} className="jigsaw-thumb-img" />
          <span className="jigsaw-thumb-tag">
            <Eye size={11} /> 原圖
          </span>
        </button>

        <div className="jigsaw-meta-info">
          <div className="jigsaw-title-row">
            <strong>{puzzle.title}</strong>
            <span className="mini-chip chip-gold">📖 {puzzle.chapterRef}</span>
          </div>
          <p>{puzzle.storySummary}</p>
        </div>

        <div className="jigsaw-helper-btns">
          <button
            type="button"
            className="party-btn btn-cream btn-sm"
            onClick={handlePeekOriginal}
            disabled={finished}
          >
            <Eye size={14} /> 偷看原圖
          </button>
          <button
            type="button"
            className={`party-btn btn-sm ${showNumbers ? 'btn-amber' : 'btn-cream'}`}
            onClick={() => {
              partyAudio.playTap();
              setNumbersUntil(showNumbers ? 0 : Date.now() + 4000);
            }}
            disabled={finished}
          >
            <Hash size={14} /> {showNumbers ? '格號已開' : '閃看格號'}
          </button>
        </div>
      </div>

      {/* 5×5 拼圖盤面（歸位自動鎖定，完成後縫隙消失呈現完整插畫） */}
      <div className="jigsaw-board-frame">
        <div
          className={`jigsaw-grid-5x5 ${finished ? 'is-completed' : ''}`}
          role="grid"
          aria-label={`${puzzle.title} 5 乘 5 拼圖盤面`}
        >
          {board.map((tileId, slotIdx) => {
            const isLocked = tileId === slotIdx;
            const isSelected = selectedSlot === slotIdx;
            const isJustLocked = justLockedSlots.includes(slotIdx);

            const srcRow = Math.floor(tileId / GRID_SIZE);
            const srcCol = tileId % GRID_SIZE;
            const bgPosX = (srcCol / (GRID_SIZE - 1)) * 100;
            const bgPosY = (srcRow / (GRID_SIZE - 1)) * 100;

            return (
              <button
                key={slotIdx}
                type="button"
                role="gridcell"
                disabled={isLocked || finished}
                aria-label={`第 ${slotIdx + 1} 格，目前是第 ${tileId + 1} 塊拼圖${
                  isLocked ? '（已歸位鎖定）' : ''
                }`}
                className={`jigsaw-tile ${isLocked ? 'is-locked' : ''} ${
                  isSelected ? 'is-selected' : ''
                } ${isJustLocked ? 'is-just-locked' : ''}`}
                style={{
                  backgroundImage: `url(${puzzle.imageUrl})`,
                  backgroundSize: `${GRID_SIZE * 100}% ${GRID_SIZE * 100}%`,
                  backgroundPosition: `${bgPosX}% ${bgPosY}%`,
                }}
                onClick={() => handleTileTap(slotIdx)}
              >
                {showNumbers && !isLocked && !finished && (
                  <span className="jigsaw-num-badge">{tileId + 1}</span>
                )}
                {isLocked && !finished && (
                  <span className="jigsaw-lock-dot" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 2.2 秒原圖對照浮層 */}
        {showPeekOverlay && !finished && (
          <button
            type="button"
            className="jigsaw-peek-overlay"
            onClick={() => setShowPeekOverlay(false)}
            aria-label="關閉原圖參考"
          >
            <img src={puzzle.imageUrl} alt={`${puzzle.title} 完整參考圖`} />
            <span>👀 記住畫面位置！點擊任意處立刻返回拼圖</span>
          </button>
        )}
      </div>

      {/* 完成後顯示台灣手語延伸學習卡 */}
      {finished && (
        <div className="party-card jigsaw-complete-card">
          <div>
            <strong>🎉 恭喜拼出《{puzzle.title}》（{puzzle.chapterRef}）！</strong>
            <span>想用台灣手語看更多聖經人物故事與影片嗎？歡迎前往官方網站探索！</span>
          </div>
          <a
            href={JW_TSL_URL}
            target="_blank"
            rel="noreferrer"
            className="party-btn btn-teal btn-sm"
          >
            🤟 前往 JW.ORG 台灣手語 <ExternalLink size={14} />
          </a>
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
