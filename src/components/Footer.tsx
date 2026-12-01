import { MODEL } from '../data/index.ts';

const REPO_URL: string | undefined = import.meta.env.VITE_REPO_URL;

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p>
          <strong>Worth Fixing?</strong> helps people repair before they replace. Built for Arbiter Hacks V1 — Rethinking
          Waste.
        </p>
        <p>
          Repair data:{' '}
          <a href="https://openrepair.org/" target="_blank" rel="noopener noreferrer">
            Open Repair Alliance
          </a>
          , {MODEL.source.dataset}, {MODEL.source.license}. Impact factors:{' '}
          <a href="https://github.com/TheRestartProject/environmental-impact-data" target="_blank" rel="noopener noreferrer">
            The Restart Project
          </a>{' '}
          LCA data (2021), CC BY-SA 4.0. The statistics bundled here are shared under CC BY-SA 4.0; the code is MIT-licensed.
          Not affiliated with either organisation.
        </p>
        {REPO_URL && (
          <p>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              Source code and evaluation
            </a>
          </p>
        )}
      </div>
    </footer>
  );
}
