import { describe, expect, it } from 'vitest';
import { ScoreAccumulator, auc, calibration, expectedCalibrationError } from '../pipeline/metrics.ts';
import { extractTerms } from '../pipeline/terms.ts';

describe('auc', () => {
  it('is 1 for a perfect ranking, 0 for a reversed one and 0.5 for ties', () => {
    expect(auc([0.1, 0.2, 0.8, 0.9], [0, 0, 1, 1])).toBe(1);
    expect(auc([0.9, 0.8, 0.2, 0.1], [0, 0, 1, 1])).toBe(0);
    expect(auc([0.5, 0.5, 0.5, 0.5], [0, 1, 0, 1])).toBe(0.5);
  });

  it('matches the pairwise definition on a small example', () => {
    // positives {0.7, 0.4}, negatives {0.6, 0.2}: pairs won = (0.7>0.6) + (0.7>0.2) + (0.4>0.2) = 3 of 4
    expect(auc([0.7, 0.6, 0.4, 0.2], [1, 0, 1, 0])).toBe(0.75);
  });

  it('is undefined with a single class', () => {
    expect(auc([0.1, 0.2], [1, 1])).toBeNaN();
  });
});

describe('calibration', () => {
  it('bins predictions and reports observed rates', () => {
    const bins = calibration([0.05, 0.05, 0.95, 0.95, 1], [0, 0, 1, 1, 1], 10);
    expect(bins[0]).toMatchObject({ n: 2, observed: 0 });
    expect(bins[9]).toMatchObject({ n: 3, observed: 1 });
    expect(expectedCalibrationError(bins)).toBeCloseTo((2 * 0.05 + 2 * 0.05 + 0) / 5);
  });
});

describe('ScoreAccumulator', () => {
  it('scores confident correct predictions near zero loss', () => {
    const acc = new ScoreAccumulator();
    acc.add([0.999, 0.0005, 0.0005], 0);
    acc.add([0.0005, 0.0005, 0.999], 2);
    const scores = acc.result();
    expect(scores.n).toBe(2);
    expect(scores.logLoss).toBeLessThan(0.01);
    expect(scores.brier).toBeLessThan(0.01);
    expect(scores.fixed.auc).toBe(1);
  });

  it('gives a uniform guess the expected log loss', () => {
    const acc = new ScoreAccumulator();
    acc.add([1 / 3, 1 / 3, 1 / 3], 1);
    expect(acc.result().logLoss).toBeCloseTo(Math.log(3));
  });
});

describe('extractTerms', () => {
  it('takes the part after the tilde and splits alternatives', () => {
    expect(extractTerms('Household appliances electric ~ Electric kettle / Electric jug', 'Kettle')).toEqual([
      'electric kettle',
      'electric jug',
    ]);
  });

  it('keeps parenthetical alternatives together and drops generic labels', () => {
    expect(extractTerms('Electrical Item ~ Charger (battery / power supply)', 'Battery/charger/adapter')).toEqual(['charger']);
    expect(extractTerms('Misc', 'Small home electrical')).toEqual([]);
    expect(extractTerms('Lamp', 'Lamp')).toEqual([]);
  });

  it('ignores catch-all categories and model numbers', () => {
    expect(extractTerms('switch', 'Unpowered - Other')).toEqual([]);
    expect(extractTerms('Philips HD7546', 'Coffee maker')).toEqual([]);
  });
});
