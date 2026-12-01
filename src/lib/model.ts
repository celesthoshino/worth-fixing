/**
 * The "Worth Fixing?" odds model.
 *
 * It is a hierarchical back-off (empirical-Bayes smoothing) over outcome counts:
 *
 *   all repairs → product category → category × symptom → category × symptom × age
 *
 * Each level is the observed outcome mix of matching repairs, blended with the level above using
 * `m` pseudo-observations: p = (counts + m · prior) / (n + m). Big cells speak for themselves; tiny
 * cells lean on broader evidence instead of producing a wild 100% from three repairs.
 *
 * When both symptom and age are known, the prior for the 3-way cell multiplies the symptom estimate
 * by the category's age effect (an independence assumption), then lets the real 3-way counts
 * override it as they accumulate. `m` is chosen on a validation year in pipeline/build.ts.
 */
import type { AgeBucket } from './age.ts';
import { roundShares } from './format.ts';
import type { BarrierId, Triple } from './outcomes.ts';
import { normalize, total } from './outcomes.ts';
import type { SymptomId } from './symptoms.ts';

export type AgeCounts = Partial<Record<AgeBucket, Triple>>;

export interface SymptomCell {
  counts: Triple;
  age: AgeCounts;
}

export interface CategoryStats {
  /** Exact ORDS `product_category`. */
  ords: string;
  /** Outcome counts for rows with a known status. */
  counts: Triple;
  /** Rows whose repair status was "Unknown" (excluded from all rates). */
  unknown: number;
  age: AgeCounts;
  symptoms: Partial<Record<SymptomId, SymptomCell>>;
  /** End-of-life rows by recorded barrier. */
  barriers: Partial<Record<BarrierId, number>>;
  /** Real item names mined from `partner_product_category`, with frequency. */
  terms: Array<[string, number]>;
}

export interface GlobalStats {
  counts: Triple;
  unknown: number;
  age: AgeCounts;
  barriers: Partial<Record<BarrierId, number>>;
  byYear: Record<string, Triple>;
  countries: number;
  providers: number;
  firstEvent: string;
  lastEvent: string;
  symptomRows: number;
  ageRows: number;
}

export interface SourceFile {
  name: string;
  sha256: string;
  rows: number;
}

export interface RepairModel {
  schema: 1;
  generatedAt: string;
  source: {
    dataset: string;
    url: string;
    commit: string;
    license: string;
    files: SourceFile[];
  };
  /** Pseudo-observation strength `m` used when blending each level with its parent. */
  smoothing: number;
  global: GlobalStats;
  categories: CategoryStats[];
}

/** Everything `predict` needs — lets the pipeline evaluate models trained on subsets of the data. */
export interface CountsModel {
  smoothing: number;
  global: { counts: Triple };
}

export interface PredictInput {
  symptom?: SymptomId | null;
  age?: AgeBucket | null;
}

export type Basis = 'category' | 'category+age' | 'category+symptom' | 'category+symptom+age';

export interface Prediction {
  /** Probabilities in the order [fixed, repairable, end of life]; they sum to 1. */
  probs: Triple;
  /** Repairs that match every detail used for this estimate. */
  exactMatches: number;
  /** All repairs with a known outcome in the category. */
  categoryTotal: number;
  basis: Basis;
}

/** Blends observed counts with a prior distribution worth `m` pseudo-observations. */
export function blend(counts: Triple | undefined, prior: Triple, m: number): Triple {
  const c = counts ?? [0, 0, 0];
  const denominator = total(c) + m;
  if (denominator <= 0) return [prior[0], prior[1], prior[2]];
  return [
    (c[0] + m * prior[0]) / denominator,
    (c[1] + m * prior[1]) / denominator,
    (c[2] + m * prior[2]) / denominator,
  ];
}

export function predict(model: CountsModel, category: CategoryStats, input: PredictInput = {}): Prediction {
  const m = model.smoothing;
  const pCategory = blend(category.counts, normalize(model.global.counts), m);
  const categoryTotal = total(category.counts);

  const age = input.age ?? null;
  const cell = input.symptom ? category.symptoms[input.symptom] : undefined;
  const ageCounts = age ? category.age[age] : undefined;
  const pCategoryAge = age ? blend(ageCounts, pCategory, m) : null;

  if (!cell) {
    if (age && pCategoryAge) {
      return { probs: pCategoryAge, exactMatches: total(ageCounts ?? [0, 0, 0]), categoryTotal, basis: 'category+age' };
    }
    return { probs: pCategory, exactMatches: categoryTotal, categoryTotal, basis: 'category' };
  }

  const pSymptom = blend(cell.counts, pCategory, m);
  if (!age || !pCategoryAge) {
    return { probs: pSymptom, exactMatches: total(cell.counts), categoryTotal, basis: 'category+symptom' };
  }

  // Prior for symptom × age: the symptom estimate shifted by how age moves this category's odds.
  const shifted: Triple = [
    pSymptom[0] * (pCategoryAge[0] / pCategory[0]),
    pSymptom[1] * (pCategoryAge[1] / pCategory[1]),
    pSymptom[2] * (pCategoryAge[2] / pCategory[2]),
  ];
  const cellAge = cell.age[age];
  return {
    probs: blend(cellAge, normalize(shifted), m),
    exactMatches: total(cellAge ?? [0, 0, 0]),
    categoryTotal,
    basis: 'category+symptom+age',
  };
}

/** Chance the item can be repaired at all: fixed on the spot or fixable with a part / more time. */
export const fixableChance = (probs: Triple): number => probs[0] + probs[1];

/**
 * The fixable chance as the whole percentage shown everywhere in the app. It is built from the same
 * rounded parts as the outcome bar, so "73%" always equals the two blue segments added together.
 */
export function fixablePercent(probs: Triple): number {
  const shares = roundShares(probs);
  return (shares[0] ?? 0) + (shares[1] ?? 0);
}

export type VerdictKey = 'great' | 'good' | 'fair' | 'long';

export interface Verdict {
  key: VerdictKey;
  title: string;
  advice: string;
}

/** Plain-language verdict from the (displayed) chance an item gets fixed or is fixable. */
export function verdictFor(probs: Triple): Verdict {
  const chance = fixablePercent(probs);
  if (chance >= 80) {
    return { key: 'great', title: 'Very likely worth fixing', advice: 'Most items like this get repaired. Don’t bin it.' };
  }
  if (chance >= 65) {
    return { key: 'good', title: 'Good odds', advice: 'Well worth a repair attempt before you replace it.' };
  }
  if (chance >= 50) {
    return { key: 'fair', title: 'Worth a try', advice: 'About a coin flip or better — and a repair café check is free.' };
  }
  return {
    key: 'long',
    title: 'A long shot — but not hopeless',
    advice: 'Many like this couldn’t be saved. Get a free diagnosis before buying new, and recycle it properly if it’s done.',
  };
}
