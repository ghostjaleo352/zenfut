/// <reference types="vite/client" />

interface AppBridge {
  minimize(): void;
  toggleMaximize(): void;
  close(): void;
  /** Writes the page's localStorage to disk now (missing in bridges older than 1.35.5). */
  flushStorage?(): void;
  /** The interface language kept in a file of the app's folder (missing in bridges older than 1.36.6). */
  prefs?: { getLang(): string | null; setLang(lang: string): void };
  isMaximized(): Promise<boolean>;
  onMaximizedChange(cb: (maximized: boolean) => void): () => void;
  /** Desktop only: the page zoom in percent after Ctrl + wheel / Ctrl +/-/0. */
  onZoomChange(cb: (percent: number) => void): () => void;
  onShotNavigate(cb: (page: string) => void): () => void;
  /** The app's version from package.json (read-only). */
  appVersion(): Promise<string>;
  userData: import('./lib/storage/userData').UserDataBridge;
  fatalCache: import('./lib/fatal/fatalCache').FatalCacheBridge;
  sync: import('./lib/sync/syncRuntime').SyncBridge;
  squads: import('./lib/squads/squadsCloud').SquadsBridge;
  updates: import('./lib/updates/updates').UpdatesBridge;
}

interface Window {
  zenfut?: AppBridge;
}
