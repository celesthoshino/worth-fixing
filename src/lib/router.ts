/**
 * A tiny hash router: #/check?item=kettle&symptom=heating&age=5-10, #/data, #/log.
 * Hash routing keeps every view shareable and works on static hosts such as GitHub Pages.
 */
import { useEffect, useState } from 'react';

export const PAGES = ['check', 'data', 'log'] as const;
export type Page = (typeof PAGES)[number];

export interface Route {
  page: Page;
  params: URLSearchParams;
}

export type RouteParams = Record<string, string | null | undefined>;

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  const [path = '', query = ''] = raw.split('?');
  const page = (PAGES as readonly string[]).includes(path) ? (path as Page) : 'check';
  return { page, params: new URLSearchParams(query) };
}

export function buildHash(page: Page, params: RouteParams = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== '') search.set(key, value);
  }
  const query = search.toString();
  return `#/${page}${query ? `?${query}` : ''}`;
}

/** Navigates by updating the hash. `replace` avoids a new history entry (used while typing/choosing). */
export function navigate(page: Page, params: RouteParams = {}, replace = false): void {
  const hash = buildHash(page, params);
  if (hash === window.location.hash) return;
  if (replace) {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = hash;
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = (): void => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
