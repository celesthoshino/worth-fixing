/**
 * "My repairs": a private log kept only in this browser (localStorage). It closes the loop from
 * "what are my odds?" to "what did I do, and did it work?" — the measurement a real deployment
 * would aggregate (opt-in) to show whether the tool changes behaviour.
 */
import { isAgeBucket, type AgeBucket } from './age.ts';
import { categoryBySlug, repairImpact } from './categories.ts';
import { isSymptomId, type SymptomId } from './symptoms.ts';

export const PLANS = {
  diy: 'Fix it myself',
  'repair-cafe': 'Take it to a repair café',
  pro: 'Take it to a repair shop',
  replace: 'Replace it',
} as const;

export type Plan = keyof typeof PLANS;
export type LogOutcome = 'fixed' | 'not-fixed';

export interface LogEntry {
  id: string;
  slug: string;
  symptom: SymptomId | null;
  age: AgeBucket | null;
  plan: Plan;
  /** Chance it was fixable when the user checked, for comparing odds with real outcomes. */
  odds: number;
  outcome: LogOutcome | null;
  createdAt: string;
}

export const STORAGE_KEY = 'worth-fixing:repairs:v1';

function isPlan(value: unknown): value is Plan {
  return typeof value === 'string' && value in PLANS;
}

function isEntry(value: unknown): value is LogEntry {
  if (typeof value !== 'object' || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    typeof e.slug === 'string' &&
    categoryBySlug(e.slug) !== undefined &&
    (e.symptom === null || isSymptomId(e.symptom)) &&
    (e.age === null || isAgeBucket(e.age)) &&
    isPlan(e.plan) &&
    typeof e.odds === 'number' &&
    (e.outcome === null || e.outcome === 'fixed' || e.outcome === 'not-fixed') &&
    typeof e.createdAt === 'string'
  );
}

function defaultStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // private mode or blocked storage
  }
}

/** Reads the log, silently dropping anything malformed. Never throws. */
export function loadLog(storage: Storage | null = defaultStorage()): LogEntry[] {
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/** Persists the log. Returns false if storage is unavailable (the app keeps working in memory). */
export function saveLog(entries: readonly LogEntry[], storage: Storage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

export interface LogSummary {
  checked: number;
  fixed: number;
  notFixed: number;
  replaced: number;
  wasteKg: number;
  co2eKg: number;
}

/** Totals for the "My repairs" page; only items marked fixed count towards impact. */
export function summarize(entries: readonly LogEntry[]): LogSummary {
  const summary: LogSummary = { checked: entries.length, fixed: 0, notFixed: 0, replaced: 0, wasteKg: 0, co2eKg: 0 };
  for (const entry of entries) {
    if (entry.plan === 'replace') summary.replaced++;
    if (entry.outcome === 'not-fixed') summary.notFixed++;
    if (entry.outcome !== 'fixed') continue;
    summary.fixed++;
    const meta = categoryBySlug(entry.slug);
    const impact = meta ? repairImpact(meta) : null;
    if (impact) {
      summary.wasteKg += impact.wasteKg;
      summary.co2eKg += impact.co2eKg ?? 0;
    }
  }
  return summary;
}
