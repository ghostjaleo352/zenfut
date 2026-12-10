import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useT } from '../../lib/i18n/useT';
import { browserStorage } from '../../lib/storage/browserStorage';
import {
  CUSTOM_THEME_ID, DEFAULT_CUSTOM, customTokens, readCustomTheme, saveCustomTheme, tokensStyle, type CustomColors,
} from '../../lib/theme/customTheme';
import { THEMES, themeById } from '../../lib/theme/palettes';
import { THEME_STORAGE_KEY, applyTheme, readThemePreference, saveThemePreference } from '../../lib/theme/themePreference';
import { themeMood, themeName } from '../../lib/theme/themeText';
import { CustomThemeEditor } from './CustomThemeEditor';
import { ThemeMock } from './ThemeMock';
import { appliedMessage, nextThemeIndex } from './themeGrid';
import './appearance.css';

/** Predefined themes + the custom one, in tile order. */
const TILE_IDS: readonly string[] = [...THEMES.map((th) => th.id), CUSTOM_THEME_ID];

function initialColors(): CustomColors {
  const saved = readCustomTheme(browserStorage(), THEME_STORAGE_KEY);
  return saved ? { bg: saved.palette.bg, key: saved.palette.key, text: saved.palette.text, accent: saved.palette.accent } : DEFAULT_CUSTOM;
}

/**
 * Configuración > Apariencia: the predefined themes plus "Personalizado" (the user's own 2-4 colours) as a radio group of
 * tiles with a mini preview each. Picking a tile only previews it (large mock above the grid); "Aplicar tema" switches the
 * whole app and saves the choice.
 */
export function AppearanceSection() {
  const t = useT();
  const [active, setActive] = useState(() => readThemePreference(browserStorage()));
  const [selected, setSelected] = useState(active);
  const [message, setMessage] = useState<string | null>(null);
  const [colors, setColors] = useState<CustomColors>(initialColors);
  const [savedColors, setSavedColors] = useState<CustomColors>(initialColors);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const isCustom = selected === CUSTOM_THEME_ID;
  const customStyle = useMemo(() => tokensStyle(customTokens(colors)), [colors]);
  const name = isCustom ? t('settings.appearance.custom.name') : themeName(themeById(selected));
  const mood = isCustom ? t('settings.appearance.custom.mood') : themeMood(themeById(selected));
  const customDirty = JSON.stringify(colors) !== JSON.stringify(savedColors);
  const isActive = selected === active && !(isCustom && customDirty);

  const select = (id: string) => {
    setSelected(id);
    setMessage(null);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const index = TILE_IDS.indexOf(selected);
    const next = nextThemeIndex(e.key, index, TILE_IDS.length);
    if (next === null) return;
    e.preventDefault();
    select(TILE_IDS[next]);
    tiles.current[next]?.focus();
  };
  const apply = () => {
    const storage = browserStorage();
    if (isCustom) {
      const saved = saveCustomTheme(storage, THEME_STORAGE_KEY, colors);
      if (!saved) { setMessage(t('settings.appearance.custom.saveFailed')); return; }
      setSavedColors(colors);
    }
    applyTheme(selected, document, storage);
    const ok = saveThemePreference(storage, selected);
    setActive(selected);
    setMessage(appliedMessage(name, ok));
    tiles.current[TILE_IDS.indexOf(selected)]?.focus();
  };

  return (
    <>
      <p className="updates-copy">{t('settings.appearance.copy')}</p>
      <div className="theme-stage">
        <ThemeMock themeId={selected} detailed tokens={isCustom ? customStyle : undefined} />
        <div className="theme-stage-info">
          <p className="theme-stage-kicker">{t(isActive ? 'settings.appearance.activeTheme' : 'settings.appearance.preview')}</p>
          <h3 className="theme-stage-name">{name}</h3>
          <p className="theme-stage-mood">{mood}</p>
          <div className="updates-actions">
            <button type="button" className="updates-primary" onClick={apply} disabled={isActive}>
              {t(isActive ? 'settings.appearance.applied' : 'settings.appearance.apply')}
            </button>
            {selected !== active && (
              <button type="button" className="updates-secondary" onClick={() => select(active)}>{t('settings.appearance.backToActive')}</button>
            )}
          </div>
        </div>
      </div>
      {isCustom && <CustomThemeEditor colors={colors} onChange={(next) => { setColors(next); setMessage(null); }} />}
      <p className="sr-only" aria-live="polite">{message ?? ''}</p>
      {message && <p className="updates-message" aria-hidden="true">{message}</p>}
      <div className="theme-grid" role="radiogroup" aria-label={t('settings.appearance.themes')}>
        {TILE_IDS.map((id, i) => {
          const checked = id === selected;
          const custom = id === CUSTOM_THEME_ID;
          const th = custom ? null : themeById(id);
          return (
            <button
              key={id}
              ref={(el) => { tiles.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={`theme-tile${checked ? ' on' : ''}${id === active ? ' active' : ''}${custom ? ' custom' : ''}`}
              onClick={() => select(id)}
              onKeyDown={onKeyDown}
            >
              <ThemeMock themeId={id} tokens={custom ? customStyle : undefined} />
              {custom && (
                <span className="theme-tile-mark" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z" />
                    <circle cx="7.5" cy="11" r="1" fill="currentColor" /><circle cx="10.5" cy="7.5" r="1" fill="currentColor" /><circle cx="15" cy="8" r="1" fill="currentColor" />
                  </svg>
                </span>
              )}
              <span className="theme-tile-text">
                <span className="theme-tile-name">{th ? themeName(th) : t('settings.appearance.custom.name')}</span>
                <span className="theme-tile-mood">{th ? themeMood(th) : t('settings.appearance.custom.tileMood')}</span>
              </span>
              {id === active && <span className="theme-tile-badge">{t('settings.appearance.activeBadge')}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
