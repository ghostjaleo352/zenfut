import { BRAND } from '../../brand';
import { browserStorage, readStored, writeStoredText, type StorageLike } from '../storage/browserStorage';
import { themeStorageKey } from './bootScript';
import { CUSTOM_THEME_ID, clearInlineTokens, readCustomTheme, setInlineTokens, type StyleTarget } from './customTheme';
import { DEFAULT_THEME_ID, isThemeId, themeById } from './palettes';
import { tokensFor } from './tokens';

/**
 * The chosen theme is a device preference kept in localStorage (not in the synced user data): it must be readable
 * synchronously before the first paint (theme-boot.js, see bootScript.ts, reads this same key), and the deployed sync
 * server refuses any item it does not know, so adding it to the sync document would need a server release first.
 * "custom" is valid only while a custom palette is saved (customTheme.ts).
 */
export const THEME_STORAGE_KEY = themeStorageKey(BRAND.storagePrefix);

const hasCustom = (storage: Pick<Storage, 'getItem'> | null): boolean => readCustomTheme(storage, THEME_STORAGE_KEY) !== null;

/** The saved theme id, or the default one when nothing valid is saved (or the storage is blocked). */
export function readThemePreference(storage: Pick<Storage, 'getItem'> | null): string {
  return readStored(storage, THEME_STORAGE_KEY, (raw) => {
    if (raw === CUSTOM_THEME_ID) return hasCustom(storage) ? raw : DEFAULT_THEME_ID;
    return isThemeId(raw) ? raw : DEFAULT_THEME_ID;
  }, DEFAULT_THEME_ID);
}

/** Saves the theme id. False when it is not a known theme (or "custom" without a saved palette) or nothing could be saved. */
export function saveThemePreference(storage: StorageLike | null, id: string): boolean {
  if (id === CUSTOM_THEME_ID ? !hasCustom(storage) : !isThemeId(id)) return false;
  return writeStoredText(storage, THEME_STORAGE_KEY, id);
}

/** What applyTheme touches: the root element and (optionally) the theme-color meta tag. */
export interface ThemeTarget {
  readonly documentElement: { setAttribute(name: string, value: string): void } & Partial<StyleTarget>;
  querySelector(selector: string): { setAttribute(name: string, value: string): void } | null;
}

/**
 * Shows `id` on the whole app (html data-theme) and tints the browser / PWA bar with the theme's dark tone. The custom
 * theme has no stylesheet: its tokens go inline on the root element (and are cleared for any other theme).
 */
export function applyTheme(id: string, target: ThemeTarget = document, storage: Pick<Storage, 'getItem'> | null = browserStorage()): void {
  const root = target.documentElement;
  const custom = id === CUSTOM_THEME_ID ? readCustomTheme(storage, THEME_STORAGE_KEY) : null;
  if (custom) {
    root.setAttribute('data-theme', CUSTOM_THEME_ID);
    if (root.style) setInlineTokens(root as StyleTarget, custom.tokens);
    target.querySelector('meta[name="theme-color"]')?.setAttribute('content', custom.tokens['--bg-1']);
    return;
  }
  if (root.style) clearInlineTokens(root as StyleTarget);
  const theme = themeById(id);
  root.setAttribute('data-theme', theme.id);
  target.querySelector('meta[name="theme-color"]')?.setAttribute('content', tokensFor(theme)['--bg-1']);
}
