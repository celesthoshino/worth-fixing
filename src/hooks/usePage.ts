import { useEffect, type RefObject } from 'react';

/** Sets the document title while a page (or item) is shown. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/**
 * Moves focus to a page's main heading when the page (or `key`) changes, so keyboard and
 * screen-reader users land at the new content instead of on <body>. The heading needs tabIndex={-1}.
 */
export function useFocusHeading(ref: RefObject<HTMLElement | null>, key: string): void {
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [ref, key]);
}
