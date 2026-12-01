/** Sanity checks on the bundled model, so a bad pipeline run can never ship silently. */
import { describe, expect, it } from 'vitest';
import { EVALUATION, ITEMS, MIN_SYMPTOM_REPAIRS, MODEL, POPULAR_SLUGS, itemBySlug, symptomOptions } from '../src/data/index.ts';
import { CATEGORIES } from '../src/lib/categories.ts';
import { predict } from '../src/lib/model.ts';
import { total } from '../src/lib/outcomes.ts';
import { symptomApplies } from '../src/lib/symptoms.ts';

describe('bundled model', () => {
  it('covers every category with real data', () => {
    expect(ITEMS).toHaveLength(CATEGORIES.length);
    for (const item of ITEMS) expect(total(item.stats.counts)).toBeGreaterThan(500);
  });

  it('adds up: category counts sum to the global counts', () => {
    const summed = ITEMS.reduce((acc, i) => acc + total(i.stats.counts), 0);
    expect(summed).toBe(total(MODEL.global.counts));
    expect(total(MODEL.global.counts)).toBeGreaterThan(500_000);
  });

  it('only stores symptoms where they make sense', () => {
    for (const item of ITEMS) {
      for (const symptom of Object.keys(item.stats.symptoms)) {
        expect(symptomApplies(symptom as never, item.stats.ords)).toBe(true);
      }
    }
  });

  it('offers only symptoms with enough evidence', () => {
    for (const item of ITEMS) {
      for (const option of symptomOptions(item)) expect(option.repairs).toBeGreaterThanOrEqual(MIN_SYMPTOM_REPAIRS);
    }
  });

  it('produces valid predictions for every item', () => {
    for (const item of ITEMS) {
      const { probs } = predict(MODEL, item.stats);
      expect(probs[0] + probs[1] + probs[2]).toBeCloseTo(1, 10);
    }
  });

  it('has every quick pick available', () => {
    for (const slug of POPULAR_SLUGS) expect(itemBySlug(slug)).toBeDefined();
  });

  it('ships a held-out evaluation that beats the baselines', () => {
    const variants = Object.fromEntries(EVALUATION.test.variants.map((v) => [v.id, v]));
    expect(EVALUATION.test.testRows).toBeGreaterThan(100_000);
    expect(variants.full?.logLoss).toBeLessThan(variants.category?.logLoss ?? 0);
    expect(variants.category?.logLoss).toBeLessThan(variants.global?.logLoss ?? 0);
    expect(variants.full?.ece).toBeLessThan(0.05);
  });
});
