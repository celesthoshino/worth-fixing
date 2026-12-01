import { useEffect, useRef } from 'react';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { useRepairLog } from './hooks/useRepairLog.ts';
import { useRoute } from './lib/router.ts';
import { CheckPage } from './pages/CheckPage.tsx';
import { DataPage } from './pages/DataPage.tsx';
import { LogPage } from './pages/LogPage.tsx';

export function App() {
  const route = useRoute();
  const log = useRepairLog();
  const main = useRef<HTMLElement>(null);
  const item = route.params.get('item');

  // New page (or new item) → start at the top, like a normal page load. Pages set their own titles.
  useEffect(() => {
    window.scrollTo?.({ top: 0 });
  }, [route.page, item]);

  return (
    <>
      <button type="button" className="skip-link" onClick={() => main.current?.focus()}>
        Skip to content
      </button>
      <Header page={route.page} logCount={log.entries.length} />
      <main id="main" ref={main} tabIndex={-1}>
        {route.page === 'check' && <CheckPage params={route.params} log={log} />}
        {route.page === 'data' && <DataPage />}
        {route.page === 'log' && <LogPage log={log} />}
      </main>
      <Footer />
    </>
  );
}
