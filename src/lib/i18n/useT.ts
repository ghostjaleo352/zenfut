import { useSyncExternalStore } from 'react';
import { translatorFor, type Translate } from './index';
import { getLocale, subscribeLocale } from './locale';
import type { Locale } from './types';

/** The interface language; the component re-renders when it changes (Configuración > Idioma). */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribeLocale, getLocale, getLocale);
}

/**
 * The translate function of the current language: `t('key', params)` and `t.n('key', count)`. Components that show text
 * call it so a language change re-renders them, even inside memoised pages; text helpers they call (lib/…Text.ts) read
 * the same current language.
 */
export function useT(): Translate {
  return translatorFor(useLocale());
}
