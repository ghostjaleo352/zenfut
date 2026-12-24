import { afterEach, describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DICTIONARIES, LANG_STORAGE_KEY, formatDate, formatNumber, getLocale, readLocalePreference, saveLocalePreference, setLocale, subscribeLocale, t, tn, translatorFor, type TKey } from './index';
import { es } from './messages/es';
import { en } from './messages/en';
import { interpolate, leafPaths, lookup, placeholdersOf, translate } from './translate';
import { ConfirmBar } from '../../components/ConfirmBar';
import { changeSummaryText, resultText } from '../updates/updates';
import { changeSummary, type Changes } from '../../updater/buildUpdate';

const noTarget = null;

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
}

afterEach(() => setLocale('es', noTarget));

describe('dictionaries', () => {
  it('have exactly the same keys in Spanish and English', () => {
    expect(leafPaths(en).sort()).toEqual(leafPaths(es).sort());
  });

  it('use the same {placeholders} in both languages for every text', () => {
    const mismatches = leafPaths(es).filter((path) =>
      placeholdersOf(lookup(es, path)!).join() !== placeholdersOf(lookup(en, path)!).join());
    expect(mismatches).toEqual([]);
  });

  it('have no empty texts and no text left identical by mistake in long sentences', () => {
    const empty = leafPaths(es).filter((p) => lookup(es, p) === '' || lookup(en, p) === '');
    expect(empty).toEqual([]);
    // Long Spanish sentences copied into en.ts unchanged are a missed translation (short ones like "SBCs" are fine).
    const untranslated = leafPaths(es).filter((p) => lookup(es, p)!.length > 30 && lookup(es, p) === lookup(en, p));
    expect(untranslated).toEqual([]);
  });

  it('keep the plural pairs complete ({ one, other })', () => {
    const paths = leafPaths(es);
    const ones = paths.filter((p) => p.endsWith('.one')).map((p) => p.slice(0, -4));
    for (const base of ones) expect(paths).toContain(`${base}.other`);
  });
});

describe('t()', () => {
  it('reads Spanish by default and English once chosen', () => {
    expect(getLocale()).toBe('es');
    expect(t('shell.nav.settings')).toBe('Configuración');
    setLocale('en', noTarget);
    expect(t('shell.nav.settings')).toBe('Settings');
    expect(t('shell.nav.settings', undefined, 'es')).toBe('Configuración');
  });

  it('fills the placeholders and leaves unknown ones visible', () => {
    expect(t('shell.app.loadError', { error: 'boom' })).toBe('Error al cargar los datos: boom');
    expect(interpolate('{a} y {b}', { a: 1 })).toBe('1 y {b}');
    expect(interpolate('sin nada')).toBe('sin nada');
  });

  it('falls back to Spanish, then to the key, for a key built at run time', () => {
    expect(translate({ a: { b: 'only en' } }, { a: { c: 'solo es' } }, 'a.c')).toBe('solo es');
    expect(translate({}, {}, 'missing.key')).toBe('missing.key');
    expect(t('shell.nav.nope' as TKey)).toBe('shell.nav.nope');
    // A path that stops on a branch is not a text.
    expect(lookup(es, 'shell.nav')).toBeUndefined();
  });

  it('picks the singular or the plural and formats the count', () => {
    expect(tn('settings.changes.newCards', 1)).toBe('1 carta nueva');
    expect(tn('settings.changes.newCards', 12_345)).toBe('12.345 cartas nuevas');
    expect(tn('settings.changes.newCards', 0, undefined, 'en')).toBe('0 new cards');
    expect(tn('settings.changes.newCards', 1234, undefined, 'en')).toBe('1,234 new cards');
  });

  it('gives bound translators that change identity with the language', () => {
    const tEs = translatorFor('es');
    const tEn = translatorFor('en');
    expect(tEs).not.toBe(tEn);
    expect(translatorFor('en')).toBe(tEn);
    expect(tEn('settings.title')).toBe('Settings');
    expect(tEn.n('settings.changes.changedCards', 2)).toBe('2 updated cards');
    expect(tEn.locale).toBe('en');
  });

  it('every dictionary is registered', () => {
    expect(Object.keys(DICTIONARIES).sort()).toEqual(['en', 'es']);
  });
});

describe('language preference', () => {
  it('reads English (the install language) when nothing, garbage or a blocked storage is there', () => {
    expect(readLocalePreference(null)).toBe('en');
    expect(readLocalePreference(memoryStorage({ [LANG_STORAGE_KEY]: 'fr' }))).toBe('en');
    expect(readLocalePreference({ getItem: () => { throw new Error('blocked'); } })).toBe('en');
    expect(readLocalePreference(memoryStorage({ [LANG_STORAGE_KEY]: 'es' }))).toBe('es');
    // The desktop file wins over a localStorage that lost the choice (or never had it).
    expect(readLocalePreference(null, 'es')).toBe('es');
    expect(readLocalePreference(memoryStorage({ [LANG_STORAGE_KEY]: 'en' }), 'es')).toBe('es');
    expect(readLocalePreference(memoryStorage({ [LANG_STORAGE_KEY]: 'es' }), 'xx')).toBe('es');
  });

  it('saves a known language under <prefix>.lang and reads it back', () => {
    const storage = memoryStorage();
    expect(LANG_STORAGE_KEY.endsWith('.lang')).toBe(true);
    expect(saveLocalePreference(storage, 'en')).toBe(true);
    expect(readLocalePreference(storage)).toBe('en');
    expect(saveLocalePreference(storage, 'de')).toBe(false);
  });

  it('tells the listeners and sets <html lang> when the language changes', () => {
    const attrs: Record<string, string> = {};
    let calls = 0;
    const off = subscribeLocale(() => { calls++; });
    setLocale('en', { documentElement: { setAttribute: (n, v) => { attrs[n] = v; } } });
    setLocale('en', noTarget);
    off();
    setLocale('es', noTarget);
    expect(attrs.lang).toBe('en');
    expect(calls).toBe(1);
  });
});

describe('formatting', () => {
  it('uses es-ES in Spanish and en-GB in English', () => {
    expect(formatNumber(1234.5, undefined, 'es')).toBe('1234,5');
    expect(formatNumber(12345.5, undefined, 'es')).toBe('12.345,5');
    expect(formatNumber(12345.5, undefined, 'en')).toBe('12,345.5');
    const day = new Date(Date.UTC(2026, 10, 23, 12));
    const opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' };
    expect(formatDate(day, opts, 'es')).toBe('23/11/2026');
    expect(formatDate(day, opts, 'en')).toBe('23/11/2026');
    expect(formatDate(day, { month: 'long', timeZone: 'UTC' }, 'en')).toBe('November');
  });

  it('follows the current language when none is given', () => {
    setLocale('en', noTarget);
    expect(formatNumber(0.5, { style: 'percent' })).toBe('50%');
  });
});

describe('texts rendered in English', () => {
  const changes: Changes = {
    newCards: [{} as Changes['newCards'][number], {} as Changes['newCards'][number]], changedCards: 1, newGroups: [], changedGroups: [{ id: 1, name: 'x' }],
    newEvos: [], newEvosStandard: [], standardChanged: false, fatalChanged: true, newObjectives: [], changedObjectives: [],
    newRarities: [], gameVersion: '27.1',
  };

  it('a component (ConfirmBar) shows its cancel button in the chosen language', () => {
    const render = () => renderToStaticMarkup(createElement(ConfirmBar, { question: 'Q?', confirmLabel: 'OK', onConfirm: () => undefined, onCancel: () => undefined }));
    expect(render()).toContain('>Cancelar<');
    setLocale('en', noTarget);
    expect(render()).toContain('>Cancel<');
  });

  it('the update summary matches the main process one in Spanish and is English in English', () => {
    expect(changeSummaryText(changes)).toBe(changeSummary(changes));
    setLocale('en', noTarget);
    expect(changeSummaryText(changes)).toBe('2 new cards · 1 updated card · 1 updated SBC group · new Fatal bonuses · new game version (27.1)');
    expect(resultText({ status: 'updated', summary: 'x', warnings: [], errors: [], changes })).toMatch(/^New: 2 new cards/);
  });
});
