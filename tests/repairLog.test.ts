import { describe, expect, it } from 'vitest';
import { categoryBySlug } from '../src/lib/categories.ts';
import { STORAGE_KEY, loadLog, saveLog, summarize, type LogEntry } from '../src/lib/repairLog.ts';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

const entry = (overrides: Partial<LogEntry> = {}): LogEntry => ({
  id: 'x',
  slug: 'vacuum',
  symptom: 'motor',
  age: '5-10',
  plan: 'repair-cafe',
  odds: 0.74,
  outcome: null,
  createdAt: '2026-11-20T10:00:00.000Z',
  ...overrides,
});

describe('repair log storage', () => {
  it('round-trips entries', () => {
    const storage = new MemoryStorage();
    expect(saveLog([entry()], storage)).toBe(true);
    expect(loadLog(storage)).toEqual([entry()]);
  });

  it('drops malformed or unknown entries instead of crashing', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify([entry(), { id: 1 }, entry({ slug: 'not-a-thing' }), 'junk']));
    expect(loadLog(storage)).toHaveLength(1);
    storage.setItem(STORAGE_KEY, '{not json');
    expect(loadLog(storage)).toEqual([]);
  });

  it('copes with unavailable or failing storage', () => {
    expect(loadLog(null)).toEqual([]);
    expect(saveLog([entry()], null)).toBe(false);
    const failing = new MemoryStorage();
    failing.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    expect(saveLog([entry()], failing)).toBe(false);
  });
});

describe('summarize', () => {
  it('counts only fixed items towards impact', () => {
    const vacuum = categoryBySlug('vacuum');
    const summary = summarize([
      entry({ id: 'a', outcome: 'fixed' }),
      entry({ id: 'b', outcome: 'not-fixed' }),
      entry({ id: 'c', plan: 'replace' }),
    ]);
    expect(summary.checked).toBe(3);
    expect(summary.fixed).toBe(1);
    expect(summary.notFixed).toBe(1);
    expect(summary.replaced).toBe(1);
    expect(summary.wasteKg).toBeCloseTo(vacuum?.lca?.weightKg ?? Number.NaN);
    expect(summary.co2eKg).toBeCloseTo((vacuum?.lca?.preUseCo2eKg ?? Number.NaN) * 0.5);
  });
});
