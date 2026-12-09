import { getLocale } from './locale';
import type { Locale } from './types';

/**
 * Locale-aware numbers and dates for the interface. Spanish uses es-ES (as the app always did); English uses en-GB
 * (day/month order like Spanish, 24-hour clock), matching the UK spelling of the English texts.
 */
export const INTL_TAG: Readonly<Record<Locale, string>> = { es: 'es-ES', en: 'en-GB' };

const numberFormats = new Map<string, Intl.NumberFormat>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();

function cached<F>(cache: Map<string, F>, locale: Locale, options: object | undefined, make: (tag: string) => F): F {
  const key = `${locale}|${JSON.stringify(options ?? {})}`;
  let format = cache.get(key);
  if (!format) {
    format = make(INTL_TAG[locale]);
    cache.set(key, format);
  }
  return format;
}

/** The Intl number format of the current (or the given) language. */
export function numberFormat(options?: Intl.NumberFormatOptions, locale: Locale = getLocale()): Intl.NumberFormat {
  return cached(numberFormats, locale, options, (tag) => new Intl.NumberFormat(tag, options));
}

/** The Intl date format of the current (or the given) language. */
export function dateFormat(options?: Intl.DateTimeFormatOptions, locale: Locale = getLocale()): Intl.DateTimeFormat {
  return cached(dateFormats, locale, options, (tag) => new Intl.DateTimeFormat(tag, options));
}

/** `n` with the language's separators ("1.234,5" / "1,234.5"). */
export const formatNumber = (n: number, options?: Intl.NumberFormatOptions, locale?: Locale): string =>
  numberFormat(options, locale).format(n);

/** `date` (a Date or epoch milliseconds) in the language's order. */
export const formatDate = (date: Date | number, options?: Intl.DateTimeFormatOptions, locale?: Locale): string =>
  dateFormat(options, locale).format(date);
