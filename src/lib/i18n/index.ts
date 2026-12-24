import { es, type Messages } from './messages/es';
import { en } from './messages/en';
import { formatNumber } from './format';
import { getLocale } from './locale';
import { translate } from './translate';
import type { LeafPath, Locale, MessageParams, MessageTree, PluralPath } from './types';

/**
 * The app's interface texts in every language. `es` is the source: `en` is typed with exactly its shape, so a missing,
 * extra or misspelt key does not compile (i18n.test.ts also checks it, and that both use the same {placeholders}).
 */
export const DICTIONARIES: Readonly<Record<Locale, MessageTree>> = { es, en };

/** Any text of the app: "settings.language.title". */
export type TKey = LeafPath<Messages>;
/** A text with a singular and a plural form (`{ one, other }`), for tn(). */
export type TPluralKey = PluralPath<TKey>;

/** The text `key` in the current (or the given) language, with its `{placeholders}` filled in. */
export function t(key: TKey, params?: MessageParams, locale: Locale = getLocale()): string {
  return translate(DICTIONARIES[locale], DICTIONARIES.es, key, params);
}

/** The singular or plural form of `key` for `count`; `{n}` is the count formatted for the language ("1.234"). */
export function tn(key: TPluralKey, count: number, params?: MessageParams, locale: Locale = getLocale()): string {
  const form = count === 1 ? 'one' : 'other';
  return translate(DICTIONARIES[locale], DICTIONARIES.es, `${key}.${form}`, { n: formatNumber(count, undefined, locale), ...params });
}

/** t() and tn() bound to one language (what useT() returns: a new function per language, so memos see the change). */
export interface Translate {
  (key: TKey, params?: MessageParams): string;
  n(key: TPluralKey, count: number, params?: MessageParams): string;
  readonly locale: Locale;
}

const translators = new Map<Locale, Translate>();

export function translatorFor(locale: Locale): Translate {
  let bound = translators.get(locale);
  if (!bound) {
    const fn = (key: TKey, params?: MessageParams) => t(key, params, locale);
    bound = Object.assign(fn, { n: (key: TPluralKey, count: number, params?: MessageParams) => tn(key, count, params, locale), locale });
    translators.set(locale, bound);
  }
  return bound;
}

export type { Locale } from './types';
export { LOCALES, DEFAULT_LOCALE, isLocale } from './types';
export { getLocale, setLocale, subscribeLocale, readLocalePreference, saveLocalePreference, keepLocaleOnDesktop, LANG_STORAGE_KEY } from './locale';
export { formatNumber, formatDate, numberFormat, dateFormat, INTL_TAG } from './format';
