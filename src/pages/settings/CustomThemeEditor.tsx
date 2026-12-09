import { useT } from '../../lib/i18n/useT';
import { autoAccent, autoText, type CustomColors } from '../../lib/theme/customTheme';

interface Props { colors: CustomColors; onChange: (next: CustomColors) => void }

const FIELDS: readonly { id: keyof CustomColors; optional: boolean }[] = [
  { id: 'bg', optional: false },
  { id: 'key', optional: false },
  { id: 'text', optional: true },
  { id: 'accent', optional: true },
];

/** The 2 to 4 colours of the "Personalizado" theme: background and highlight always, text and accent optional (Auto). */
export function CustomThemeEditor({ colors, onChange }: Props) {
  const t = useT();
  const shown = (id: keyof CustomColors): string => {
    if (id === 'text') return colors.text ?? autoText(colors.bg);
    if (id === 'accent') return colors.accent ?? autoAccent(colors.bg, colors.key);
    return colors[id];
  };
  return (
    <fieldset className="theme-custom">
      <legend className="theme-custom-title">{t('settings.appearance.custom.title')}</legend>
      <p className="theme-custom-copy">{t('settings.appearance.custom.copy')}</p>
      <div className="theme-custom-grid">
        {FIELDS.map((f) => {
          const auto = f.optional && colors[f.id] === null;
          const label = t(`settings.appearance.custom.fields.${f.id}.label`);
          return (
            <div key={f.id} className={`theme-color${auto ? ' auto' : ''}`}>
              <label className="theme-color-swatch">
                <input type="color" value={shown(f.id)} aria-label={label} onChange={(e) => onChange({ ...colors, [f.id]: e.target.value })} />
                <span className="theme-color-name">{label}</span>
                <span className="theme-color-hint">{t(`settings.appearance.custom.fields.${f.id}.hint`)}</span>
              </label>
              {f.optional && (
                <label className="theme-color-auto">
                  <input type="checkbox" checked={auto} onChange={(e) => onChange({ ...colors, [f.id]: e.target.checked ? null : shown(f.id) })} />
                  {t('settings.appearance.custom.auto')}
                </label>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
