/** Shapes of the held-out evaluation written by pipeline/build.ts and shown on the "The data" page. */

export const EVAL_VARIANTS = ['global', 'category', 'category+age', 'category+symptom', 'full'] as const;

export type EvalVariant = (typeof EVAL_VARIANTS)[number];

export const EVAL_VARIANT_LABELS: Record<EvalVariant, string> = {
  global: 'Overall repair rate (baseline)',
  category: 'Product category only',
  'category+age': 'Category + age',
  'category+symptom': 'Category + symptom',
  full: 'Worth Fixing? (category + symptom + age)',
};

export interface CalibrationBin {
  /** Inclusive lower and exclusive upper edge of predicted probability (the last bin includes 1). */
  from: number;
  to: number;
  n: number;
  meanPredicted: number;
  observed: number;
}

export interface BinaryScores {
  brier: number;
  auc: number;
}

export interface Scores {
  n: number;
  /** Multi-class log loss (cross-entropy), natural log. Lower is better. */
  logLoss: number;
  /** Multi-class Brier score: mean over rows of Σ_k (p_k − y_k)². Lower is better. */
  brier: number;
  /** "Fixed" vs not. */
  fixed: BinaryScores;
  /** "Fixed or repairable" vs end of life. */
  fixable: BinaryScores;
  calibration: CalibrationBin[];
  /** Expected calibration error of P(fixed). */
  ece: number;
}

export type ScoreSummary = Omit<Scores, 'calibration'>;

export interface VariantScores extends ScoreSummary {
  id: EvalVariant;
  label: string;
}

export interface CategoryCheck {
  ords: string;
  n: number;
  predictedFixed: number;
  observedFixed: number;
  predictedFixable: number;
  observedFixable: number;
}

export interface EvaluationSummary {
  generatedAt: string;
  smoothing: number;
  validation: {
    trainBefore: string;
    validateFrom: string;
    validateTo: string;
    grid: Array<{ m: number; logLoss: number }>;
  };
  test: {
    trainBefore: string;
    testFrom: string;
    testTo: string;
    trainRows: number;
    testRows: number;
    variants: VariantScores[];
    /** Calibration of the full model's P(fixed) on the test set. */
    calibration: CalibrationBin[];
    /** The same comparison restricted to electrical items, where symptoms apply. */
    electricalVariants: VariantScores[];
    coverage: { electricalRows: number; withSymptom: number; withAge: number };
    categoryChecks: CategoryCheck[];
  };
}
