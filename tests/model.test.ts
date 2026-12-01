import { describe, expect, it } from 'vitest';
import { roundShares } from '../src/lib/format.ts';
import {
  blend,
  fixableChance,
  fixablePercent,
  predict,
  verdictFor,
  type CategoryStats,
  type CountsModel,
} from '../src/lib/model.ts';
import type { Triple } from '../src/lib/outcomes.ts';

const sum = (t: Triple): number => t[0] + t[1] + t[2];

const model: CountsModel = { smoothing: 10, global: { counts: [500, 200, 300] } };

const category: CategoryStats = {
  ords: 'Kettle',
  counts: [400, 100, 500],
  unknown: 3,
  age: { '20+': [90, 5, 5], '0-2': [1, 0, 1] },
  symptoms: {
    heating: { counts: [100, 20, 280], age: { '20+': [8, 1, 1] } },
    cable_plug: { counts: [2, 0, 0], age: {} },
  },
  barriers: {},
  terms: [],
};

describe('blend', () => {
  it('returns the prior when there is no data', () => {
    expect(blend(undefined, [0.5, 0.3, 0.2], 10)).toEqual([0.5, 0.3, 0.2]);
  });

  it('adds m pseudo-observations from the prior', () => {
    const p = blend([10, 0, 0], [0, 0, 1], 10);
    expect(p[0]).toBeCloseTo(0.5);
    expect(p[2]).toBeCloseTo(0.5);
  });

  it('lets large samples dominate', () => {
    expect(blend([9000, 0, 1000], [0, 0, 1], 10)[0]).toBeGreaterThan(0.89);
  });
});

describe('predict', () => {
  it('uses the category when nothing else is known', () => {
    const p = predict(model, category);
    expect(p.basis).toBe('category');
    expect(p.exactMatches).toBe(1000);
    expect(p.categoryTotal).toBe(1000);
    expect(p.probs[0]).toBeCloseTo((400 + 10 * 0.5) / 1010);
  });

  it('refines by symptom, then by symptom and age', () => {
    const withSymptom = predict(model, category, { symptom: 'heating' });
    expect(withSymptom.basis).toBe('category+symptom');
    expect(withSymptom.exactMatches).toBe(400);
    expect(withSymptom.probs[2]).toBeGreaterThan(0.6);

    const withAge = predict(model, category, { symptom: 'heating', age: '20+' });
    expect(withAge.basis).toBe('category+symptom+age');
    expect(withAge.exactMatches).toBe(10);
    // Old kettles do much better in this category, so the age shift lifts the heating estimate.
    expect(withAge.probs[0]).toBeGreaterThan(withSymptom.probs[0]);
  });

  it('shrinks tiny cells towards broader evidence', () => {
    const p = predict(model, category, { symptom: 'cable_plug' });
    expect(p.exactMatches).toBe(2);
    expect(p.probs[0]).toBeLessThan(0.6); // two lucky fixes do not mean 100%
  });

  it('falls back gracefully for a symptom with no data', () => {
    const p = predict(model, category, { symptom: 'screen', age: '0-2' });
    expect(p.basis).toBe('category+age');
  });

  it('always returns a valid probability distribution', () => {
    for (const input of [{}, { symptom: 'heating' as const }, { age: '0-2' as const }, { symptom: 'heating' as const, age: '20+' as const }]) {
      const { probs } = predict(model, category, input);
      expect(sum(probs)).toBeCloseTo(1, 10);
      for (const p of probs) expect(p).toBeGreaterThan(0);
    }
  });
});

describe('verdictFor', () => {
  it.each([
    [[0.7, 0.15, 0.15], 'great'],
    [[0.5, 0.2, 0.3], 'good'],
    [[0.4, 0.15, 0.45], 'fair'],
    [[0.2, 0.1, 0.7], 'long'],
  ] as Array<[Triple, string]>)('%j → %s', (probs, key) => {
    expect(verdictFor(probs).key).toBe(key);
  });

  it('measures "fixable" as fixed plus repairable', () => {
    expect(fixableChance([0.5, 0.2, 0.3])).toBeCloseTo(0.7);
  });

  it('shows one consistent percentage: the two blue segments of the bar added together', () => {
    const probs: Triple = [0.524, 0.204, 0.272];
    const shares = roundShares(probs);
    expect(fixablePercent(probs)).toBe((shares[0] ?? 0) + (shares[1] ?? 0));
    expect(fixablePercent(probs)).toBe(100 - (shares[2] ?? 0));
  });

  it('bases the verdict on the percentage shown, never the unrounded value', () => {
    const probs: Triple = [0.6, 0.1996, 0.2004]; // 79.96% unrounded, shown as 80%
    expect(fixablePercent(probs)).toBe(80);
    expect(verdictFor(probs).key).toBe('great');
  });
});
