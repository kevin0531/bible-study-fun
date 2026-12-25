/**
 * 零外部音檔輕量 Web Audio 派對音效合成器（溫馨清脆、不刺耳）
 */
class PartyAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delaySec = 0,
  ): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state === 'closed') return;

    try {
      const now = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // iOS Safari 鎖屏喚醒或音訊資源忙碌時靜默略過，絕不拋錯中斷遊戲
    }
  }

  public playTap(): void {
    this.playTone(540, 0.07, 'sine', 0.1);
  }

  public playMatch(combo = 1): void {
    const step = Math.min(combo, 8);
    const base = 523.25 * Math.pow(1.06, step - 1);
    this.playTone(base, 0.12, 'triangle', 0.15, 0);
    this.playTone(base * 1.25, 0.16, 'triangle', 0.15, 0.06);
  }

  public playOops(): void {
    this.playTone(260, 0.12, 'sine', 0.11, 0);
    this.playTone(215, 0.16, 'sine', 0.1, 0.08);
  }

  public playFlip(): void {
    this.playTone(420, 0.06, 'triangle', 0.08, 0);
    this.playTone(620, 0.06, 'triangle', 0.07, 0.035);
  }

  public playDiceTick(): void {
    this.playTone(360 + Math.random() * 240, 0.05, 'triangle', 0.09);
  }

  public playSkillHarp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.24, 'triangle', 0.13, idx * 0.055));
  }

  public playStarFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => this.playTone(n, 0.28, 'triangle', 0.16, idx * 0.08));
  }
}

export const partyAudio = new PartyAudioEngine();
