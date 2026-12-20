/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_UNLOCK_ALL_WORLDS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
