/// <reference types="vite/client" />

interface AppBridge {
  minimize(): void;
  toggleMaximize(): void;
  close(): void;
  /** Writes the page's localStorage to disk now (missing in bridges older than 1.35.5). */
  flushStorage?(): void;
  /** The interface language kept in a file of the app's folder (missing in bridges older than 1.36.6). */
  prefs?: { getLang(): string | null; setLang(lang: string): void };
  /** New app versions (missing in bridges older than 1.36.7). */
  appUpdate?: {
    status(): Promise<AppUpdateState>;
    install(when: 'now' | 'quit'): Promise<boolean>;
    onChange(cb: (state: AppUpdateState) => void): () => void;
  };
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

/** What the desktop app says about a newer version of itself (electron/main.cjs, appUpdate:changed). */
type AppUpdateState =
  | { status: 'idle' }
  | { status: 'downloading'; version: string; progress: number }
  | { status: 'ready'; version: string; onQuit?: boolean }
  | { status: 'installing'; version: string };
