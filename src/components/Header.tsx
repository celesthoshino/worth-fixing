import { Moon, Sun, Wrench } from 'lucide-react';
import { useTheme } from '../hooks/useTheme.ts';
import type { Page } from '../lib/router.ts';

const NAV: ReadonlyArray<{ page: Page; label: string; short: string }> = [
  { page: 'check', label: 'Check an item', short: 'Check' },
  { page: 'data', label: 'The data', short: 'Data' },
  { page: 'log', label: 'My repairs', short: 'My repairs' },
];

export function Header({ page, logCount }: { page: Page; logCount: number }) {
  const [theme, toggleTheme] = useTheme();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#/check">
          <span className="brand-mark" aria-hidden="true">
            <Wrench size={18} strokeWidth={2.25} />
          </span>
          <span className="brand-name">Worth Fixing?</span>
        </a>
        <nav aria-label="Main">
          <ul className="nav">
            {NAV.map((link) => (
              <li key={link.page}>
                <a href={`#/${link.page}`} aria-current={page === link.page ? 'page' : undefined}>
                  {/* Only one label is displayed (CSS), so screen readers also hear just one. */}
                  <span className="nav-label-long">{link.label}</span>
                  <span className="nav-label-short">{link.short}</span>
                  {link.page === 'log' && logCount > 0 && (
                    <span className="badge" aria-label={`${logCount} saved`}>
                      {logCount}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className="icon-button theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
