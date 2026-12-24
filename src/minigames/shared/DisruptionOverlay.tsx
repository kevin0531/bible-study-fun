import React, { useEffect } from 'react';
import { CHARACTERS_BY_ID } from '../../data/characters';
import type { ActiveDisruption } from '../types';

interface DisruptionOverlayProps {
  disruption: ActiveDisruption | null;
  onDismiss: () => void;
}

/**
 * 100% 零暴力考查班趣味干擾浮層（飛鴿古代捲軸／海霧泡泡／溫柔豎琴音符／彩虹護盾擋下）
 */
export const DisruptionOverlay: React.FC<DisruptionOverlayProps> = ({
  disruption,
  onDismiss,
}) => {
  useEffect(() => {
    if (!disruption) return;
    const ms = disruption.blockedByShield ? 1700 : disruption.kind === 'scroll_peek' ? 2800 : 2100;
    const t = window.setTimeout(onDismiss, ms);
    return () => window.clearTimeout(t);
  }, [disruption, onDismiss]);

  if (!disruption) return null;

  const casterChar = CHARACTERS_BY_ID[disruption.fromCharacterId];

  if (disruption.blockedByShield) {
    return (
      <div className="disruption-toast toast-shield" role="status" aria-live="polite">
        🌈 彩虹方舟護盾擋下了 {disruption.fromName}（{casterChar.name}）的趣味干擾！
      </div>
    );
  }

  if (disruption.kind === 'scroll_peek') {
    return (
      <button
        type="button"
        className="disruption-scroll-card"
        onClick={onDismiss}
        aria-label="點擊滑開飛鴿書信捲軸"
      >
        <span className="scroll-emoji">✉️📜</span>
        <strong>收到 {disruption.fromName}（{casterChar.name}）的飛鴿書信！</strong>
        <span>「願平安與喜樂常伴你！」—— 點一下立刻撥開捲軸</span>
      </button>
    );
  }

  if (disruption.kind === 'bubble_shuffle') {
    return (
      <div className="disruption-toast toast-bubble" role="status" aria-live="polite">
        🫧 {disruption.fromName}（{casterChar.name}）吹來海霧大泡泡，卡片輕柔洗牌囉！
      </div>
    );
  }

  return (
    <div className="disruption-toast toast-harp" role="status" aria-live="polite">
      🎵 {disruption.fromName}（{casterChar.name}）彈起溫柔豎琴，金色音符飄過現場！
    </div>
  );
};
