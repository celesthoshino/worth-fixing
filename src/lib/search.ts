/**
 * Typo-tolerant item search across category names, curated synonyms and 1,400+ real item names
 * mined from repair logs in several languages ("staubsauger", "waterkoker", "grille-pain", …).
 *
 * Two modes:
 *  - Name mode: the whole query is matched against every name (exact, prefix, word-prefix,
 *    substring, typo).
 *  - Sentence mode (when name mode finds nothing): the query is read word by word, ignoring filler
 *    words and accepting only whole-word matches, so "my tv won't turn on" finds TV or monitor and
 *    not "turntable". Words that describe a part or symptom ("screen", "speaker") rank below the
 *    item word, so "phone screen cracked" finds the phone.
 */
import type { CategoryMeta } from './categories.ts';
import { detectSymptoms, normalizeText } from './symptoms.ts';

type EntryKind = 'label' | 'synonym' | 'term';

interface Entry {
  slug: string;
  display: string;
  norm: string;
  words: string[];
  kind: EntryKind;
  /** Popularity bonus (0–10). */
  weight: number;
}

export interface SearchIndex {
  entries: Entry[];
  /** Every normalised name, so short item words like "tv" and "pc" survive sentence parsing. */
  names: ReadonlySet<string>;
  /** Repairs per category, used to break ties in favour of common items. */
  popularity: ReadonlyMap<string, number>;
}

export interface SearchHit {
  slug: string;
  score: number;
  /** The name that matched, e.g. "staubsauger" for the Vacuum category. */
  matched: string;
}

/** Score taken off every sentence-mode match, so a direct name match always outranks it. */
const SENTENCE_PENALTY = 15;
/** Extra penalty when the matched word is itself a part or symptom ("screen", "speaker"). */
const PART_WORD_PENALTY = 15;
/** Bonus per additional distinct query word that points at the same item. */
const MULTI_WORD_BONUS = 6;
/** How far below the best sentence-mode match a hit may score and still be shown. */
const SENTENCE_MARGIN = 12;

/** Words that describe the situation rather than the item; ignored when reading a sentence. */
const FILLER = new Set([
  'the', 'and', 'but', 'with', 'that', 'this', 'its', 'his', 'her', 'our', 'your', 'their', 'has', 'have',
  'had', 'was', 'were', 'are', 'not', 'won', 'wont', 'doesn', 'doesnt', 'don', 'dont', 'isn', 'isnt', 'can',
  'cant', 'cannot', 'didn', 'didnt', 'will', 'would', 'does', 'did', 'keeps', 'keep', 'makes', 'make', 'made',
  'turn', 'turns', 'turning', 'turned', 'work', 'works', 'working', 'worked', 'broken', 'broke', 'break',
  'stopped', 'stop', 'stops', 'anymore', 'any', 'more', 'very', 'really', 'just', 'still', 'some', 'when',
  'after', 'again', 'also', 'from', 'into', 'then', 'than', 'there', 'what', 'why', 'how', 'help', 'need',
  'needs', 'please', 'fix', 'fixed', 'fixing', 'repair', 'repaired', 'start', 'starts', 'old', 'new', 'one',
  'all', 'off', 'out', 'for', 'too', 'got', 'get', 'gets', 'now', 'today', 'suddenly',
]);

/** Normalises for search: accent-free, lowercase, punctuation as spaces. */
export function normalizeQuery(text: string): string {
  return normalizeText(text)
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSearchIndex(
  categories: readonly CategoryMeta[],
  termsBySlug: ReadonlyMap<string, ReadonlyArray<readonly [string, number]>>,
  popularity: ReadonlyMap<string, number> = new Map(),
): SearchIndex {
  const entries: Entry[] = [];
  const seen = new Set<string>();
  const add = (slug: string, display: string, kind: EntryKind, weight: number): void => {
    const norm = normalizeQuery(display);
    if (norm.length < 2) return;
    const key = `${slug}|${norm}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({ slug, display, norm, words: norm.split(' '), kind, weight });
  };

  for (const category of categories) {
    add(category.slug, category.label, 'label', 10);
    add(category.slug, category.ords.replace(/^Unpowered - /, ''), 'label', 9);
    for (const synonym of category.synonyms) add(category.slug, synonym, 'synonym', 8);
    for (const [term, count] of termsBySlug.get(category.slug) ?? []) {
      add(category.slug, term, 'term', Math.min(8, Math.log10(count + 1) * 2.5));
    }
  }
  return { entries, names: new Set(entries.map((e) => e.norm)), popularity };
}

/**
 * Optimal-string-alignment (Damerau–Levenshtein) distance: insertions, deletions, substitutions and
 * adjacent swaps ("kettel" → "kettle") each cost 1. Gives up early once it exceeds `max`.
 */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, (previous[j - 1] ?? 0) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, (beforePrevious[j - 2] ?? 0) + 1);
      }
      current.push(value);
      if (value < rowMin) rowMin = value;
    }
    // Row minima never decrease (a swap costs at least as much as the row above), so this is safe.
    if (rowMin > max) return max + 1;
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length] ?? max + 1;
}

function fuzzyBudget(length: number): number {
  if (length >= 8) return 2;
  if (length >= 4) return 1;
  return 0;
}

/** Name mode: how well a whole query matches one entry (0 = no match). */
function scoreName(query: string, queryWords: string[], entry: Entry): number {
  if (entry.norm === query) return 100;
  if (entry.norm.startsWith(query)) return 85 - Math.min(10, entry.norm.length - query.length);
  if (queryWords.length > 0 && queryWords.every((qw) => entry.words.some((w) => w.startsWith(qw)))) {
    return 70;
  }
  if (query.length >= 3 && entry.norm.includes(query)) return 50;
  const budget = fuzzyBudget(query.length);
  if (budget > 0) {
    if (editDistance(query, entry.norm, budget) <= budget) return 45;
    if (entry.words.some((w) => w.length >= 4 && editDistance(query, w, budget) <= budget)) return 35;
  }
  return 0;
}

/** Sentence mode: only whole names, whole words, or a one-letter typo in a longer word. */
function scoreWord(candidate: string, entry: Entry): number {
  if (entry.norm === candidate) return 100;
  if (candidate.includes(' ')) return 0;
  if (entry.words.includes(candidate)) return 70;
  if (candidate.length >= 5) {
    if (editDistance(candidate, entry.norm, 1) <= 1) return 40;
    if (entry.words.some((w) => w.length >= 5 && editDistance(candidate, w, 1) <= 1)) return 35;
  }
  return 0;
}

interface Ranked extends SearchHit {
  /** Distinct query words (or phrases) that pointed at this item. */
  words: number;
}

function sortHits(index: SearchIndex, hits: Iterable<Ranked>): Ranked[] {
  return [...hits].sort(
    (a, b) =>
      b.score - a.score ||
      b.words - a.words ||
      (index.popularity.get(b.slug) ?? 0) - (index.popularity.get(a.slug) ?? 0) ||
      a.slug.localeCompare(b.slug),
  );
}

function nameMode(index: SearchIndex, query: string): Ranked[] {
  const queryWords = query.split(' ').filter(Boolean);
  const best = new Map<string, Ranked>();
  for (const entry of index.entries) {
    const base = scoreName(query, queryWords, entry);
    if (base === 0) continue;
    const score = base + entry.weight;
    const current = best.get(entry.slug);
    if (!current || score > current.score) best.set(entry.slug, { slug: entry.slug, score, matched: entry.display, words: 1 });
  }
  return sortHits(index, best.values());
}

function sentenceMode(index: SearchIndex, query: string): Ranked[] {
  const words = query.split(' ').filter(Boolean);
  const candidates: string[] = [];
  // Two-word names first ("hair dryer", "phone charger"), then meaningful single words.
  for (let i = 0; i + 1 < words.length; i++) {
    const phrase = `${words[i]} ${words[i + 1]}`;
    if (index.names.has(phrase)) candidates.push(phrase);
  }
  for (const word of words) {
    if (FILLER.has(word)) continue;
    if (word.length >= 3 || index.names.has(word)) candidates.push(word);
  }

  const best = new Map<string, Ranked & { seen: Set<string> }>();
  for (const candidate of candidates) {
    const penalty = SENTENCE_PENALTY + (detectSymptoms(candidate).length > 0 ? PART_WORD_PENALTY : 0);
    for (const entry of index.entries) {
      const base = scoreWord(candidate, entry);
      if (base === 0) continue;
      const score = base + entry.weight - penalty;
      const current = best.get(entry.slug);
      if (!current) {
        best.set(entry.slug, { slug: entry.slug, score, matched: entry.display, words: 1, seen: new Set([candidate]) });
        continue;
      }
      current.seen.add(candidate);
      if (score > current.score) {
        current.score = score;
        current.matched = entry.display;
      }
    }
  }
  const ranked = sortHits(
    index,
    [...best.values()].map(({ seen, ...hit }) => ({
      ...hit,
      words: seen.size,
      score: hit.score + MULTI_WORD_BONUS * (seen.size - 1),
    })),
  );
  const top = ranked[0]?.score ?? 0;
  return ranked.filter((hit) => hit.score >= top - SENTENCE_MARGIN);
}

/**
 * Finds the categories that best match a query: a name ("hoover", "staubsauger", "kettel") or a
 * whole sentence ("my hoover makes a grinding noise").
 */
export function search(index: SearchIndex, rawQuery: string, limit = 6): SearchHit[] {
  const query = normalizeQuery(rawQuery);
  if (query.length < 2) return [];
  const byName = nameMode(index, query);
  const ranked = byName.length > 0 ? byName : sentenceMode(index, query);
  return ranked.slice(0, limit).map(({ slug, score, matched }) => ({ slug, score, matched }));
}
