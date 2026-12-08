/**
 * The predefined app themes the user can pick in Configuración > Apariencia. Each one is four base colours (background,
 * text, key highlight, secondary accent); tokens.ts derives every CSS token of the app chrome from them. Only the app's
 * own chrome follows a theme: fonts, card renders, player stat colours and artwork never change.
 */

export interface ThemePalette {
  /** Page background ("Fondo"). */
  readonly bg: string;
  /** Main text ("Texto"). */
  readonly text: string;
  /** Key highlight: active states, borders, glows ("Key"). */
  readonly key: string;
  /** Secondary accent: gradient ends, deep highlights ("Acento"). */
  readonly accent: string;
}

export interface ThemeDef {
  /** Stable id: stored as the user's choice and used as the html data-theme value. */
  readonly id: string;
  readonly name: string;
  /** Short mood line under the name. */
  readonly mood: string;
  readonly palette: ThemePalette;
}

export const DEFAULT_THEME_ID = 'original';

export const THEMES: readonly ThemeDef[] = [
  { id: 'original', name: 'Oro ZENFUT', mood: 'Original / negro y oro', palette: { bg: '#050403', text: '#f6efe2', key: '#e3b04b', accent: '#a8761f' } },
  { id: 'cherry-cola', name: 'Cherry Cola', mood: 'Guerra / sangre', palette: { bg: '#2A0A0D', text: '#FFE4E1', key: '#F28B82', accent: '#C0262E' } },
  { id: 'midnight-bloom', name: 'Midnight Bloom', mood: 'Misterio / arte', palette: { bg: '#0A0A1F', text: '#FFFFFF', key: '#E05297', accent: '#7B2CBF' } },
  { id: 'steel-sky', name: 'Steel Sky', mood: 'Neutral / moderno', palette: { bg: '#0F172A', text: '#FFFFFF', key: '#94A3B8', accent: '#CBD5E1' } },
  { id: 'volcanic', name: 'Volcanic', mood: 'Destrucción / fuego', palette: { bg: '#0D0D0D', text: '#FFFFFF', key: '#FF401C', accent: '#FFB347' } },
  { id: 'deep-ocean', name: 'Deep Ocean', mood: 'Narrada / documental', palette: { bg: '#0A1A4A', text: '#FFFFFF', key: '#2A8FD8', accent: '#7FD4F5' } },
  { id: 'aurora-night', name: 'Aurora Night', mood: 'Misterio / noche', palette: { bg: '#0B1033', text: '#D6FFE9', key: '#4FF0B4', accent: '#2E8BC0' } },
];

export const THEME_IDS: readonly string[] = THEMES.map((t) => t.id);

export const isThemeId = (value: unknown): value is string => typeof value === 'string' && THEME_IDS.includes(value);

/** The theme with this id, or the default one. */
export function themeById(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
