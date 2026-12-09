import { readStored, writeStoredJson, type StorageLike } from '../storage/browserStorage';
import { BLACK, WHITE, contrast, mix, parseHex, toHex } from './color';
import type { ThemePalette } from './palettes';
import { THEME_TOKENS, deriveTokens, type ThemeTokens } from './tokens';

/**
 * "Personalizado" theme (Configuración > Apariencia): the user picks the background and the highlight colour (required)
 * and, optionally, the text and the secondary accent; the rest of the tokens are derived like any predefined theme. The
 * palette AND its derived tokens are saved together, so theme-boot.js can paint the theme before the first frame
 * without knowing how tokens are derived (see bootScript.ts).
 */
export const CUSTOM_THEME_ID = 'custom';

export const customThemeKey = (themeKey: string): string => `${themeKey}.custom`;

/** The two required colours and the two optional ones (null = automatic). */
export interface CustomColors { bg: string; key: string; text: string | null; accent: string | null }

export interface SavedCustomTheme { palette: ThemePalette; tokens: ThemeTokens }

const HEX = /^#[0-9a-f]{6}$/i;
export const isHexColor = (value: unknown): value is string => typeof value === 'string' && HEX.test(value);

export const DEFAULT_CUSTOM: CustomColors = { bg: '#0b0f1a', key: '#36d399', text: null, accent: null };

/** Automatic text: white or a near-black ink, whichever reads better on the background. */
export function autoText(bg: string): string {
  const b = parseHex(bg);
  const dark = mix(b, BLACK, 0.85);
  return contrast(WHITE, b) >= contrast(dark, b) ? '#ffffff' : toHex(dark);
}

/** Automatic accent: the highlight sunk a third of the way into the background. */
export const autoAccent = (bg: string, key: string): string => toHex(mix(parseHex(key), parseHex(bg), 0.35));

/** The full four-colour palette, filling the automatic ones. */
export function completePalette(c: CustomColors): ThemePalette {
  return {
    bg: c.bg.toLowerCase(),
    key: c.key.toLowerCase(),
    text: (c.text ?? autoText(c.bg)).toLowerCase(),
    accent: (c.accent ?? autoAccent(c.bg, c.key)).toLowerCase(),
  };
}

export const customTokens = (c: CustomColors): ThemeTokens => deriveTokens(completePalette(c));

function parseSaved(raw: string | null): SavedCustomTheme | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<SavedCustomTheme> | null;
    const p = value?.palette;
    if (!p || ![p.bg, p.text, p.key, p.accent].every(isHexColor)) return null;
    // Tokens are re-derived from the palette: a stale or edited token map never reaches the page.
    return { palette: p, tokens: deriveTokens(p) };
  } catch {
    return null;
  }
}

export const readCustomTheme = (storage: Pick<Storage, 'getItem'> | null, themeKey: string): SavedCustomTheme | null =>
  readStored(storage, customThemeKey(themeKey), parseSaved, null);

export function saveCustomTheme(storage: StorageLike | null, themeKey: string, c: CustomColors): SavedCustomTheme | null {
  if (![c.bg, c.key].every(isHexColor) || (c.text !== null && !isHexColor(c.text)) || (c.accent !== null && !isHexColor(c.accent))) return null;
  const palette = completePalette(c);
  const saved = { palette, tokens: deriveTokens(palette) };
  return writeStoredJson(storage, customThemeKey(themeKey), saved) ? saved : null;
}

/** What the inline tokens are written on (the root element, or a preview). */
export interface StyleTarget { style: { setProperty(name: string, value: string): void; removeProperty(name: string): string } }

export function setInlineTokens(target: StyleTarget, tokens: ThemeTokens): void {
  for (const name of THEME_TOKENS) target.style.setProperty(name, tokens[name]);
}

export function clearInlineTokens(target: StyleTarget): void {
  for (const name of THEME_TOKENS) target.style.removeProperty(name);
}

/** The same tokens as a React style object (for a preview element). */
export const tokensStyle = (tokens: ThemeTokens): Record<string, string> =>
  Object.fromEntries(THEME_TOKENS.map((name) => [name, tokens[name]]));
