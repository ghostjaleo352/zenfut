import { useRef, useState, type KeyboardEvent } from 'react';
import { browserStorage } from '../../lib/storage/browserStorage';
import { THEMES, themeById } from '../../lib/theme/palettes';
import { applyTheme, readThemePreference, saveThemePreference } from '../../lib/theme/themePreference';
import { themeMood, themeName } from '../../lib/theme/themeText';
import { useT } from '../../lib/i18n/useT';
import { ThemeMock } from './ThemeMock';
import { appliedMessage, nextThemeIndex } from './themeGrid';
import './appearance.css';

/**
 * Configuración > Apariencia: the predefined themes as a radio group of tiles with a mini preview each. Picking a tile
 * only previews it (large mock above the grid); "Aplicar tema" switches the whole app and saves the choice.
 */
export function AppearanceSection() {
  const t = useT();
  const [active, setActive] = useState(() => readThemePreference(browserStorage()));
  const [selected, setSelected] = useState(active);
  const [message, setMessage] = useState<string | null>(null);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const theme = themeById(selected);
  const isActive = selected === active;

  const select = (id: string) => {
    setSelected(id);
    setMessage(null);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const index = THEMES.findIndex((th) => th.id === selected);
    const next = nextThemeIndex(e.key, index, THEMES.length);
    if (next === null) return;
    e.preventDefault();
    select(THEMES[next].id);
    tiles.current[next]?.focus();
  };
  const apply = () => {
    applyTheme(theme.id);
    const saved = saveThemePreference(browserStorage(), theme.id);
    setActive(theme.id);
    setMessage(appliedMessage(themeName(theme), saved));
    // The button becomes disabled (already applied): keep the keyboard focus on the chosen tile instead of losing it.
    tiles.current[THEMES.findIndex((th) => th.id === theme.id)]?.focus();
  };

  return (
    <>
      <p className="updates-copy">{t('settings.appearance.copy')}</p>
      <div className="theme-stage">
        <ThemeMock themeId={theme.id} detailed />
        <div className="theme-stage-info">
          <p className="theme-stage-kicker">{t(isActive ? 'settings.appearance.activeTheme' : 'settings.appearance.preview')}</p>
          <h3 className="theme-stage-name">{themeName(theme)}</h3>
          <p className="theme-stage-mood">{themeMood(theme)}</p>
          <div className="updates-actions">
            <button type="button" className="updates-primary" onClick={apply} disabled={isActive}>
              {t(isActive ? 'settings.appearance.applied' : 'settings.appearance.apply')}
            </button>
            {!isActive && <button type="button" className="updates-secondary" onClick={() => select(active)}>{t('settings.appearance.backToActive')}</button>}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{message ?? ''}</p>
      {message && <p className="updates-message" aria-hidden="true">{message}</p>}
      <div className="theme-grid" role="radiogroup" aria-label={t('settings.appearance.themes')}>
        {THEMES.map((tile, i) => {
          const checked = tile.id === selected;
          return (
            <button
              key={tile.id}
              ref={(el) => { tiles.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={`theme-tile${checked ? ' on' : ''}${tile.id === active ? ' active' : ''}`}
              onClick={() => select(tile.id)}
              onKeyDown={onKeyDown}
            >
              <ThemeMock themeId={tile.id} />
              <span className="theme-tile-text">
                <span className="theme-tile-name">{themeName(tile)}</span>
                <span className="theme-tile-mood">{themeMood(tile)}</span>
              </span>
              {tile.id === active && <span className="theme-tile-badge">{t('settings.appearance.activeBadge')}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
