import { BreathLoader } from '../../components/BreathLoader';
import { slotsDone } from '../../engine/fatalSquads';
import type { FatalSquadsState } from './fatalSquadsService';
import { generatingNotice } from './fatalText';
import { useT } from '../../lib/i18n/useT';

/** What the user's LTM / evolved cards did to the squads: computing progress, then how many squads use them. */
export function UserCardsStatus({ state, usedIn, total, missingCount = 0 }: {
  state: FatalSquadsState; usedIn: number; total: number; missingCount?: number;
}) {
  const t = useT();
  const { fraction, total: steps } = state.progress;
  const done = slotsDone(state.slots);
  const pct = Math.round(((done + fraction) / steps) * 100);
  if (state.error) {
    return <p className="fg-status warn" role="alert">{t('fatal.status.failed', { error: state.error })}</p>;
  }
  if (state.personalizing) {
    return (
      <div className="fg-status" role="status">
        <p>{generatingNotice(done, steps, true)}</p>
        <div className="sbc-progress" role="progressbar" aria-label={t('fatal.status.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }
  if (!state.personalized) return null;
  const missingNote = missingCount > 0 ? t.n('fatal.status.missingNote', missingCount) : '';
  if (usedIn === 0) {
    return <p className="fg-status" role="status">{t('fatal.status.notUsed')}{missingNote}</p>;
  }
  return (
    <p className="fg-status ok" role="status">
      {t('fatal.status.used', { used: usedIn, total })}{missingNote}
    </p>
  );
}

/** First-time computation of the week's squads (progress bar), or the error that stopped it. */
export function Computing({ state }: { state: FatalSquadsState }) {
  const t = useT();
  const { done, total, fraction } = state.progress;
  const pct = Math.round(((done + fraction) / total) * 100);
  if (state.error) {
    return <div className="gen-warning panel" role="alert"><h2 className="gen-h2">{t('fatal.status.error')}</h2><p>{state.error}</p></div>;
  }
  return (
    <div className="gen-empty panel sbc-solving">
      <BreathLoader size={88} percent={pct} />
      <p role="status">{t('fatal.status.preparing', { done, total })}</p>
      <div className="sbc-progress" role="progressbar" aria-label={t('fatal.status.calcProgress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
