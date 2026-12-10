import { BRAND } from '../../brand';
import { readStored, writeStoredText, type StorageLike } from '../storage/browserStorage';
import { DEFAULT_LOCALE, INSTALL_LOCALE, isLocale, type Locale } from './types';

/**
 * The language of the app's own interface: a device preference kept in localStorage next to the theme (see
 * lib/theme/themePreference.ts; not in the synced user data, for the same reasons). It is read before the first render
 * (main.tsx) and can change at run time: every reader (useLocale / useT) re-renders when it does.
 */
export const LANG_STORAGE_KEY = `${BRAND.storagePrefix}.lang`;

let current: Locale = DEFAULT_LOCALE;
const listeners = new Set<() => void>();

/** The language the interface is shown in now. */
export const getLocale = (): Locale => current;

/** Calls `listener` after every language change; returns the unsubscribe. */
export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** What setLocale touches besides the app: the root element's lang attribute (screen readers, hyphenation). */
export interface LangTarget {
  readonly documentElement: { setAttribute(name: string, value: string): void };
}

const defaultTarget = (): LangTarget | null => (typeof document === 'undefined' ? null : document);

/** Shows the interface in `locale` (no reload) and tells every reader. */
export function setLocale(locale: Locale, target: LangTarget | null = defaultTarget()): void {
  target?.documentElement.setAttribute('lang', locale);
  if (locale === current) return;
  current = locale;
  for (const listener of [...listeners]) listener();
}

/** The saved language, or the install language (English) when nothing valid is saved (or the storage is blocked). */
export function readLocalePreference(storage: Pick<Storage, 'getItem'> | null): Locale {
  return readStored(storage, LANG_STORAGE_KEY, (raw) => (isLocale(raw) ? raw : INSTALL_LOCALE), INSTALL_LOCALE);
}

/** Saves the language. False when it is not a known one or nothing could be saved. */
export function saveLocalePreference(storage: StorageLike | null, locale: string): boolean {
  if (!isLocale(locale)) return false;
  return writeStoredText(storage, LANG_STORAGE_KEY, locale);
}
