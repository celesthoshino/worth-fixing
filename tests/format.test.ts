import { describe, expect, it } from 'vitest';
import { inTen, mass, percent, roundShares, whole } from '../src/lib/format.ts';

describe('roundShares', () => {
  it('always sums to exactly 100', () => {
    let seed = 42;
    const random = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 500; i++) {
      const shares = [random(), random(), random()];
      expect(roundShares(shares).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });

  it('gives leftover points to the largest remainders', () => {
    // Naive rounding would give 59 + 21 + 21 = 101; ties go to the earlier part.
    expect(roundShares([0.585, 0.205, 0.21])).toEqual([59, 20, 21]);
    // Naive rounding would give 33 + 33 + 33 = 99.
    expect(roundShares([1 / 3, 1 / 3, 1 / 3])).toEqual([34, 33, 33]);
    expect(roundShares([0.586, 0.2, 0.214])).toEqual([59, 20, 21]);
  });

  it('handles all-zero input', () => {
    expect(roundShares([0, 0, 0])).toEqual([0, 0, 0]);
  });
});

describe('formatters', () => {
  it('formats percentages and whole numbers', () => {
    expect(percent(0.623)).toBe('62%');
    expect(percent(0.6234, 1)).toBe('62.3%');
    expect(percent(Number.NaN)).toBe('–');
    expect(whole(601544)).toBe('601,544');
  });

  it('formats mass with sensible units', () => {
    expect(mass(0.4)).toBe('400 g');
    expect(mass(1.834)).toBe('1.8 kg');
    expect(mass(36)).toBe('36 kg');
    expect(mass(1317000)).toBe('1,317 t');
    expect(mass(2500)).toBe('2.5 t');
  });

  it('turns probabilities into plain language', () => {
    expect(inTen(0.62)).toBe('about 6 in 10');
    expect(inTen(0.02)).toBe('fewer than 1 in 10');
    expect(inTen(0.99)).toBe('almost all');
  });
});
