import { describe, expect, it } from 'vitest';
import {
  clampProgress,
  clampScore,
  sanitizeBoardRounds,
  sanitizeCharacterId,
  sanitizeChatText,
  sanitizeMiniGameId,
  sanitizeName,
  sanitizePartyMode,
  sanitizeRoomCode,
} from '../sanitize.ts';

describe('sanitize helpers', () => {
  it('sanitizes player names and strips control/HTML chars', () => {
    expect(sanitizeName('  <摩西>  ')).toBe('摩西');
    expect(sanitizeName('')).toBe('星光旅人');
    expect(sanitizeName('超過十四個字的超級長派對旅人名稱測試').length).toBeLessThanOrEqual(14);
  });

  it('validates room codes and whitelists character/game IDs', () => {
    expect(sanitizeRoomCode(' ab12 ')).toBe('AB12');
    expect(sanitizeRoomCode('bad!')).toBeNull();
    expect(sanitizeCharacterId('esther')).toBe('esther');
    expect(sanitizeCharacterId('unknown_hero')).toBe('moses');
    expect(sanitizeMiniGameId('bible-memory-flip')).toBe('bible-memory-flip');
    expect(sanitizeMiniGameId('nonexistent')).toBe('trait-link-match');
  });

  it('clamps numeric fields and mode/round options', () => {
    expect(sanitizePartyMode('freeplay')).toBe('freeplay');
    expect(sanitizePartyMode('other')).toBe('board');
    expect(sanitizeBoardRounds(5)).toBe(5);
    expect(sanitizeBoardRounds(99)).toBe(3);
    expect(clampScore(-20)).toBe(0);
    expect(clampScore(999999)).toBe(50000);
    expect(clampProgress(120)).toBe(100);
    expect(sanitizeChatText('  <script>平安！  ')).toBe('script平安！');
    expect(sanitizeChatText('   ')).toBeNull();
    expect(sanitizeChatText('哈'.repeat(200))?.length).toBe(120);
  });
});
