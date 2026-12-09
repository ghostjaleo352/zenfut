import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { browserStorage } from '../../lib/storage/browserStorage';
import {
  CUSTOM_THEME_ID, DEFAULT_CUSTOM, customTokens, readCustomTheme, saveCustomTheme, tokensStyle, type CustomColors,
} from '../../lib/theme/customTheme';
import { THEMES, themeById } from '../../lib/theme/palettes';
import { THEME_STORAGE_KEY, applyTheme, readThemePreference, saveThemePreference } from '../../lib/theme/themePreference';
import { CustomThemeEditor } from './CustomThemeEditor';
import { ThemeMock } from './ThemeMock';
import { appliedMessage, nextThemeIndex } from './themeGrid';
import './appearance.css';

const CUSTOM_NAME = 'Personalizado';
/** Predefined themes + the custom one, in tile order. */
const TILE_IDS: readonly string[] = [...THEMES.map((t) => t.id), CUSTOM_THEME_ID];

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
  const [active, setActive] = useState(() => readThemePreference(browserStorage()));
  const [selected, setSelected] = useState(active);
  const [message, setMessage] = useState<string | null>(null);
  const [colors, setColors] = useState<CustomColors>(initialColors);
  const [savedColors, setSavedColors] = useState<CustomColors>(initialColors);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const isCustom = selected === CUSTOM_THEME_ID;
  const customStyle = useMemo(() => tokensStyle(customTokens(colors)), [colors]);
  const name = isCustom ? CUSTOM_NAME : themeById(selected).name;
  const mood = isCustom ? 'Tus propios colores' : themeById(selected).mood;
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
      if (!saved) { setMessage('No se pudo guardar el tema personalizado.'); return; }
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
      <p className="updates-copy">
        Elige un tema para la app o crea el tuyo: cambia los fondos, paneles, bordes y botones. Las cartas, las estadísticas
        de los jugadores y las letras no cambian. Pruébalo en la vista previa y aplícalo cuando te guste.
      </p>
      <div className="theme-stage">
        <ThemeMock themeId={selected} detailed tokens={isCustom ? customStyle : undefined} />
        <div className="theme-stage-info">
          <p className="theme-stage-kicker">{isActive ? 'Tema activo' : 'Vista previa'}</p>
          <h3 className="theme-stage-name">{name}</h3>
          <p className="theme-stage-mood">{mood}</p>
          <div className="updates-actions">
            <button type="button" className="updates-primary" onClick={apply} disabled={isActive}>
              {isActive ? 'Tema aplicado' : 'Aplicar tema'}
            </button>
            {selected !== active && <button type="button" className="updates-secondary" onClick={() => select(active)}>Volver al activo</button>}
          </div>
        </div>
      </div>
      {isCustom && <CustomThemeEditor colors={colors} onChange={(next) => { setColors(next); setMessage(null); }} />}
      <p className="sr-only" aria-live="polite">{message ?? ''}</p>
      {message && <p className="updates-message" aria-hidden="true">{message}</p>}
      <div className="theme-grid" role="radiogroup" aria-label="Temas">
        {TILE_IDS.map((id, i) => {
          const checked = id === selected;
          const custom = id === CUSTOM_THEME_ID;
          const t = custom ? null : themeById(id);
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
              <span className="theme-tile-text">
                <span className="theme-tile-name">{t ? t.name : CUSTOM_NAME}</span>
                <span className="theme-tile-mood">{t ? t.mood : 'Crea el tuyo'}</span>
              </span>
              {id === active && <span className="theme-tile-badge">Activo</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
