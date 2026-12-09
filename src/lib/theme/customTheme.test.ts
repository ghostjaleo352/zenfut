import { describe, expect, it } from 'vitest';
import { contrast, parseHex } from './color';
import {
  CUSTOM_THEME_ID, DEFAULT_CUSTOM, autoText, completePalette, customThemeKey, readCustomTheme, saveCustomTheme,
} from './customTheme';
import { THEME_TOKENS } from './tokens';
import { THEME_STORAGE_KEY, applyTheme, readThemePreference, saveThemePreference } from './themePreference';
import { themeBootScript } from './bootScript';

const memory = () => {
  const items = new Map<string, string>();
  return { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => { items.set(k, v); }, items };
};

describe('custom theme', () => {
  it('picks a readable automatic text colour for dark and light backgrounds', () => {
    expect(autoText('#05070d')).toBe('#ffffff');
    const ink = autoText('#f4f1e8');
    expect(contrast(parseHex(ink), parseHex('#f4f1e8'))).toBeGreaterThan(7);
  });

  it('keeps the chosen colours and fills only the automatic ones', () => {
    const p = completePalette({ bg: '#101820', key: '#FFB000', text: null, accent: '#AA00FF' });
    expect(p).toMatchObject({ bg: '#101820', key: '#ffb000', accent: '#aa00ff' });
    expect(p.text).toBe('#ffffff');
  });

  it('saves palette + tokens and reads them back; refuses bad colours', () => {
    const s = memory();
    expect(saveCustomTheme(s, THEME_STORAGE_KEY, { ...DEFAULT_CUSTOM, bg: 'red' })).toBeNull();
    const saved = saveCustomTheme(s, THEME_STORAGE_KEY, DEFAULT_CUSTOM);
    expect(saved).not.toBeNull();
    const back = readCustomTheme(s, THEME_STORAGE_KEY);
    expect(back?.palette).toEqual(saved?.palette);
    for (const name of THEME_TOKENS) expect(back?.tokens[name]).toBeTruthy();
    expect(s.items.has(customThemeKey(THEME_STORAGE_KEY))).toBe(true);
  });

  it('only accepts "custom" as the theme once a palette is saved, and applies its tokens inline', () => {
    const s = memory();
    expect(saveThemePreference(s, CUSTOM_THEME_ID)).toBe(false);
    saveCustomTheme(s, THEME_STORAGE_KEY, DEFAULT_CUSTOM);
    expect(saveThemePreference(s, CUSTOM_THEME_ID)).toBe(true);
    expect(readThemePreference(s)).toBe(CUSTOM_THEME_ID);

    const attrs: Record<string, string> = {};
    const props = new Map<string, string>();
    const root = {
      setAttribute: (n: string, v: string) => { attrs[n] = v; },
      style: { setProperty: (n: string, v: string) => { props.set(n, v); }, removeProperty: (n: string) => { props.delete(n); return ''; } },
    };
    applyTheme(CUSTOM_THEME_ID, { documentElement: root, querySelector: () => null }, s);
    expect(attrs['data-theme']).toBe(CUSTOM_THEME_ID);
    expect(props.get('--bg-0')).toBe(DEFAULT_CUSTOM.bg);
    applyTheme('volcanic', { documentElement: root, querySelector: () => null }, s);
    expect(attrs['data-theme']).toBe('volcanic');
    expect(props.size).toBe(0);
  });

  it('boot script paints a saved custom theme before the app starts', () => {
    const s = memory();
    saveCustomTheme(s, THEME_STORAGE_KEY, DEFAULT_CUSTOM);
    s.setItem(THEME_STORAGE_KEY, CUSTOM_THEME_ID);
    const attrs: Record<string, string> = {};
    const props = new Map<string, string>();
    const document = { documentElement: { setAttribute: (n: string, v: string) => { attrs[n] = v; }, style: { setProperty: (n: string, v: string) => { props.set(n, v); } } } };
    new Function('window', 'document', themeBootScript(THEME_STORAGE_KEY, ['original']))({ localStorage: s }, document);
    expect(attrs['data-theme']).toBe(CUSTOM_THEME_ID);
    expect(props.get('--neon')).toBe(DEFAULT_CUSTOM.key);
  });
});
