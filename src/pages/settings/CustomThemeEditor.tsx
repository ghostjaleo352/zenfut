import { autoAccent, autoText, type CustomColors } from '../../lib/theme/customTheme';

interface Props { colors: CustomColors; onChange: (next: CustomColors) => void }

interface Field { id: keyof CustomColors; label: string; hint: string; optional: boolean }

const FIELDS: readonly Field[] = [
  { id: 'bg', label: 'Fondo', hint: 'El color de toda la app', optional: false },
  { id: 'key', label: 'Destacado', hint: 'Botones, bordes y brillos', optional: false },
  { id: 'text', label: 'Texto', hint: 'Automático si no lo eliges', optional: true },
  { id: 'accent', label: 'Acento', hint: 'Degradados y detalles', optional: true },
];

/** The 2 to 4 colours of the "Personalizado" theme: background and highlight always, text and accent optional (Auto). */
export function CustomThemeEditor({ colors, onChange }: Props) {
  const shown = (id: keyof CustomColors): string => {
    if (id === 'text') return colors.text ?? autoText(colors.bg);
    if (id === 'accent') return colors.accent ?? autoAccent(colors.bg, colors.key);
    return colors[id];
  };
  return (
    <fieldset className="theme-custom">
      <legend className="theme-custom-title">Crea tu tema</legend>
      <p className="theme-custom-copy">Elige 2, 3 o 4 colores. El texto y el acento se calculan solos si los dejas en automático.</p>
      <div className="theme-custom-grid">
        {FIELDS.map((f) => {
          const auto = f.optional && colors[f.id] === null;
          return (
            <div key={f.id} className={`theme-color${auto ? ' auto' : ''}`}>
              <label className="theme-color-swatch">
                <input
                  type="color" value={shown(f.id)} aria-label={f.label}
                  onChange={(e) => onChange({ ...colors, [f.id]: e.target.value })}
                />
                <span className="theme-color-name">{f.label}</span>
                <span className="theme-color-hint">{f.hint}</span>
              </label>
              {f.optional && (
                <label className="theme-color-auto">
                  <input
                    type="checkbox" checked={auto}
                    onChange={(e) => onChange({ ...colors, [f.id]: e.target.checked ? null : shown(f.id) })}
                  />
                  Auto
                </label>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
