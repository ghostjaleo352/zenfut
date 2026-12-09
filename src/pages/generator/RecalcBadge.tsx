import { useEffect, useState } from 'react';
import type { BestShown } from '../../engine/bestFile';
import { etaText, recalcDay, remainingMs } from '../../lib/generator/recalc';
import type { FatalSquadsState } from './fatalSquadsService';
import { t } from '../../lib/i18n';

/** How often the time left is read again (the badge text only moves by minutes). */
const TICK_MS = 30_000;
const RING_R = 15;
const RING_C = 2 * Math.PI * RING_R;

export interface RecalcInfo { title: string; detail: string; fraction: number }

/** Badge of the Best tab: null when this data's set is ready (nothing being recalculated). */
export function bestRecalc(shown: BestShown | null, now: number): RecalcInfo | null {
  const p = shown?.status === 'ready' ? null : shown?.progress;
  if (!p) return null;
  return {
    title: t('fatal.best.recalc.title', { day: recalcDay(p.startedAt ?? now) }),
    detail: p.computing ? etaText(remainingMs(p, now)) : t('fatal.best.recalc.queued'),
    fraction: p.total > 0 ? p.done / p.total : 0,
  };
}

/** Badge of a Fatal tab: waiting for the Best set, or computing the user's squads. */
export function fatalRecalc(state: FatalSquadsState, now: number): RecalcInfo | null {
  const p = state.progress;
  if (state.waitingBest) return { title: t('fatal.best.recalc.title', { day: recalcDay(now) }), detail: t('fatal.best.recalc.waitingBest'), fraction: 0 };
  if (!state.personalizing) return null;
  return {
    title: t('fatal.best.recalc.title', { day: recalcDay(p.startedAt ?? now) }),
    detail: etaText(remainingMs(p, now)),
    fraction: p.total > 0 ? Math.min(1, (p.done + p.fraction) / p.total) : 0,
  };
}

/** The current time, read again every TICK_MS while mounted. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Top-right notice while the squads of a new day are recalculated: the day, the time left and a ring that fills up. */
export function RecalcBadge({ info }: { info: RecalcInfo }) {
  const pct = Math.round(info.fraction * 100);
  return (
    <div className="recalc-badge" role="status" aria-live="polite">
      <svg className="recalc-ring" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
        <circle className="recalc-ring-track" cx="18" cy="18" r={RING_R} />
        <circle className="recalc-ring-fill" cx="18" cy="18" r={RING_R} strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - info.fraction)} />
      </svg>
      <span className="recalc-text">
        <b>{info.title}</b>
        <span>{info.detail} · {pct}%</span>
      </span>
    </div>
  );
}
