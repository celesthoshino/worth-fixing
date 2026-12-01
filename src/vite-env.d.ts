/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Repository URL, injected by the GitHub Pages workflow so the footer can link to the source. */
  readonly VITE_REPO_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
