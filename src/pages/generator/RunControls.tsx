import type { Progress, RunStatus } from './useGenerator';
import { useT } from '../../lib/i18n/useT';
import { formatNumber } from '../../lib/i18n';
import { engineLabel } from '../../lib/generator/engineText';

interface Props {
  status: RunStatus;
  progress: Progress;
  error: string | null;
  onRun: () => void;
  onCancel: () => void;
  /** With locked players chemistry 33 is no longer required (the most possible is sought). */
  hasLocks: boolean;
}

/** Generate / cancel buttons, chemistry badge and progress bar (phase + percentage). */
export function RunControls({ status, progress, error, onRun, onCancel, hasLocks }: Props) {
  const t = useT();
  const running = status === 'running';
  const percent = Math.round(Math.min(Math.max(progress.fraction, 0), 1) * 100);
  const phase = engineLabel(progress.phase);
  return (
    <div className="gen-run">
      <p className="gen-chem-badge">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1l5 5-5 5-5-5z" /></svg>
        {t(hasLocks ? 'generator.run.chemLocked' : 'generator.run.chem33')}
      </p>
      <div className="gen-run-btns">
        <button type="button" className="gen-go" disabled={running} onClick={onRun}>
          {t(running ? 'generator.run.running' : 'generator.run.run')}
        </button>
        {running && <button type="button" className="gen-cancel" onClick={onCancel}>{t('common.cancel')}</button>}
      </div>
      {running && (
        <div className="gen-progress">
          <div className="gen-progress-text">
            <span>{phase}</span>
            <b>{formatNumber(percent / 100, { style: 'percent' })}</b>
          </div>
          <div
            className="gen-bar" role="progressbar" aria-label={t('generator.run.progress')} aria-valuemin={0}
            aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${phase}, ${formatNumber(percent / 100, { style: 'percent' })}`}
          >
            <span style={{ transform: `scaleX(${percent / 100})` }} />
          </div>
        </div>
      )}
      {error && <p className="gen-error" role="alert">{t('generator.run.failed', { error: engineLabel(error) })}</p>}
    </div>
  );
}
