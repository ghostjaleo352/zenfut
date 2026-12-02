import type { KeyboardEvent } from 'react';
import type { FatalMode } from '../../engine/fatal';
import { useT } from '../../lib/i18n/useT';

interface ModeDef { id: FatalMode; label: string }

/** The mode names are the game's; their one-line help is generator.form.modes.<id>. */
const MODES: readonly ModeDef[] = [
  { id: 'sim', label: 'Fatal Sim' },
  { id: 'myclub', label: 'Fatal My Club' },
];

interface Props { mode: FatalMode; onChange: (mode: FatalMode) => void }

/** Segmented control (radio group with arrow-key navigation) for the Fatal mode. */
export function ModeSelector({ mode, onChange }: Props) {
  const t = useT();
  const current = MODES.find((m) => m.id === mode) ?? MODES[0];

  const handleKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.key === 'ArrowRight' ? 1 : -1;
    const next = MODES[(MODES.indexOf(current) + step + MODES.length) % MODES.length];
    onChange(next.id);
    (e.currentTarget.parentElement?.querySelector(`[data-mode="${next.id}"]`) as HTMLElement | null)?.focus();
  };

  return (
    <div className="gen-field">
      <div className="gen-label" id="gen-mode-label">{t('generator.form.mode')}</div>
      <div className="gen-seg" role="radiogroup" aria-labelledby="gen-mode-label">
        {MODES.map((m) => (
          <button
            key={m.id} type="button" role="radio" data-mode={m.id} aria-checked={m.id === mode}
            tabIndex={m.id === mode ? 0 : -1} className={m.id === mode ? 'on' : ''}
            onClick={() => onChange(m.id)} onKeyDown={handleKey}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="gen-help">{t(`generator.form.modes.${current.id}`)}</p>
    </div>
  );
}
