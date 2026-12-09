import type { GuidePhase, Outcome } from '../engine/myClubGuide';
import { stepTrackModel, type TrackStep } from '../lib/guide/stepTrack';
import { useT } from '../lib/i18n/useT';
import { t } from '../lib/i18n';


interface Props {
  results: readonly Outcome[];
  phase: GuidePhase | null;
}

function stepLabel(s: TrackStep): string {
  if (s.state === 'done' && s.result) return t(`components.steps.${s.result}`, { n: s.n });
  return t(s.state === 'current' ? 'components.steps.current' : 'components.steps.pending', { n: s.n });
}

/** Progress track of the match: one dot per duel (done coloured by result, current pulsing, pending dim). */
export function StepTrack({ results, phase }: Props) {
  const t = useT();
  const steps = stepTrackModel(results, phase);
  return (
    <ol className="step-track" aria-label={t('components.steps.label', { n: results.length })}>
      {steps.map((s) => (
        <li
          key={s.n} className={`step-dot ${s.state}${s.result ? ` ${s.result}` : ''}${s.n === 11 ? ' tiebreak' : ''}`}
          aria-current={s.state === 'current' ? 'step' : undefined}
        >
          <span className="step-dot-mark" aria-hidden="true">{s.n}</span>
          <span className="sr-only">{stepLabel(s)}</span>
        </li>
      ))}
    </ol>
  );
}
