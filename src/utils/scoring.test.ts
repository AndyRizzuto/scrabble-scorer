import { describe, expect, it } from 'vitest';
import { calculateBonusPoints } from './scoring';

describe('calculateBonusPoints', () => {
  it('applies letter bonuses before the word bonus', () => {
    expect(calculateBonusPoints('DOG', [2, 1, 1], 3)).toBe(21);
  });
  it('scores a blank as zero', () => {
    expect(calculateBonusPoints('DOG', [0, 1, 1], 1)).toBe(3);
  });
  it('adds 50 after the word bonus', () => {
    expect(calculateBonusPoints('DOG', [1, 1, 1], 2, true)).toBe(60);
  });
});
