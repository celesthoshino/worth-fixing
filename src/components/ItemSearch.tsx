import { Search } from 'lucide-react';
import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { SEARCH_INDEX, itemBySlug, symptomOptions, type Item } from '../data/index.ts';
import { compact } from '../lib/format.ts';
import { total } from '../lib/outcomes.ts';
import { normalizeQuery, search, type SearchHit } from '../lib/search.ts';
import { SYMPTOMS, detectSymptoms, type SymptomId } from '../lib/symptoms.ts';
import { ItemIcon } from './ItemIcon.tsx';

/** The first symptom found in free text that this item actually has data for. */
export function symptomForItem(text: string, item: Item): SymptomId | null {
  const available = new Set(symptomOptions(item).map((o) => o.id));
  return detectSymptoms(text, item.meta.ords).find((s) => available.has(s)) ?? null;
}

/**
 * The part of a query that describes the fault: the query minus the words of the item name it
 * matched. "phone screen cracked" (matched "phone") → "screen cracked"; "heater" → "".
 */
export function faultText(query: string, matchedName: string): string {
  const name = normalizeQuery(matchedName);
  const nameWords = new Set([...name.split(' '), name.replace(/ /g, '')]);
  return normalizeQuery(query)
    .split(' ')
    .filter((word) => word && !nameWords.has(word))
    .join(' ');
}

/** The symptom a search hit would pre-select, if any. */
export function symptomForHit(query: string, hit: SearchHit): SymptomId | null {
  const item = itemBySlug(hit.slug);
  return item ? symptomForItem(faultText(query, hit.matched), item) : null;
}

interface ItemSearchProps {
  onSelect: (slug: string, symptom: SymptomId | null) => void;
  autoFocus?: boolean;
}

export function ItemSearch({ onSelect, autoFocus = false }: ItemSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const listId = `${id}-list`;

  const hits = useMemo(() => search(SEARCH_INDEX, query, 6), [query]);
  const showList = open && query.trim().length >= 2;
  const activeHit = hits[Math.min(active, hits.length - 1)];
  const hintSymptom = activeHit ? symptomForHit(query, activeHit) : null;

  const choose = (hit: SearchHit): void => {
    onSelect(hit.slug, symptomForHit(query, hit));
    setQuery('');
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(hits.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (event.key === 'Enter') {
      if (showList && activeHit) {
        event.preventDefault();
        choose(activeHit);
      }
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="search">
      <label htmlFor={`${id}-input`} className="sr-only">
        What&rsquo;s broken?
      </label>
      <Search className="search-icon" size={20} aria-hidden="true" />
      <input
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && activeHit ? `${listId}-${hits.indexOf(activeHit)}` : undefined}
        autoComplete="off"
        spellCheck={false}
        autoFocus={autoFocus}
        placeholder="What's broken? Try “hoover” or “laptop won't charge”"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <div className="search-popover">
          {hits.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Matching items">
              {hits.map((hit, i) => {
                const item = itemBySlug(hit.slug);
                if (!item) return null;
                const exact = hit.matched.toLowerCase() === item.meta.label.toLowerCase();
                return (
                  <li
                    key={hit.slug}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={hit === activeHit}
                    className="search-option"
                    onMouseDown={(event) => {
                      event.preventDefault(); // keep focus in the input until we navigate
                      choose(hit);
                    }}
                    onMouseEnter={() => setActive(i)}
                  >
                    <span className="option-icon">
                      <ItemIcon icon={item.meta.icon} size={18} />
                    </span>
                    <span className="option-text">
                      <span className="option-label">{item.meta.label}</span>
                      {!exact && <span className="option-match">matched “{hit.matched}”</span>}
                    </span>
                    <span className="option-count">{compact(total(item.stats.counts))} repairs</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="search-empty">No match yet — try a simpler word like “radio”, “drill” or “jeans”.</p>
          )}
          {hintSymptom && (
            <p className="search-hint">We’ll also note the symptom: {SYMPTOMS[hintSymptom].label.toLowerCase()}.</p>
          )}
        </div>
      )}
    </div>
  );
}
