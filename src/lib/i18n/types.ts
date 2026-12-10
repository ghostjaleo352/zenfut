/** Languages the app's own interface can be shown in. Spanish is the source language and the default. */
export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'es';
/** The language of a fresh install (nothing saved yet): English. The user can switch in Configuración > Idioma. */
export const INSTALL_LOCALE: Locale = 'en';

export const isLocale = (value: unknown): value is Locale => typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/** A dictionary: nested objects whose leaves are the texts. */
export interface MessageTree {
  readonly [key: string]: string | MessageTree;
}

/** Every dotted path to a text of the dictionary `T` ("settings.language.title"). */
export type LeafPath<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : LeafPath<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Paths whose node holds a plural pair `{ one, other }` (used by tn()). */
export type PluralPath<Paths extends string, All extends string = Paths> =
  Paths extends `${infer Base}.other` ? (`${Base}.one` extends All ? Base : never) : never;

/** Values for the `{name}` placeholders of a text. */
export type MessageParams = Readonly<Record<string, string | number>>;
