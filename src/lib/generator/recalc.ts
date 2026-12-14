import { t } from '../i18n';
/** Pure helpers of the "recalculating" badge of the generator (Best and Fatal squads of a new day). */

const MINUTE_MS = 60_000;
const HOUR_MIN = 60;

export interface RunProgress {
  done: number;
  total: number;
  /** When this run began (ms) and how many plantillas were already done then; null = unknown. */
  startedAt: number | null;
  startDone: number | null;
}

/**
 * Estimated time left (ms) at this run's pace: the time spent per plantilla finished in this run, times the ones left.
 * Null until this run has finished one (no pace yet); 0 once all are done.
 */
export function remainingMs(p: RunProgress, now: number): number | null {
  const left = Math.max(0, p.total - p.done);
  if (left === 0) return 0;
  if (p.startedAt === null) return null;
  const doneHere = p.done - (p.startDone ?? 0);
  if (doneHere <= 0) return null;
  return Math.round(((now - p.startedAt) / doneHere) * left);
}

/** "faltan ~12 min" / "faltan ~1 h 35 min" / "menos de 1 min"; unknown → "calculando el tiempo restante…". */
export function etaText(ms: number | null): string {
  if (ms === null) return t('fatal.best.recalc.etaUnknown');
  if (ms < MINUTE_MS) return t('fatal.best.recalc.etaUnderMinute');
  const minutes = Math.round(ms / MINUTE_MS);
  if (minutes < HOUR_MIN) return t('fatal.best.recalc.etaMinutes', { m: minutes });
  return t('fatal.best.recalc.etaHours', { h: Math.floor(minutes / HOUR_MIN), m: minutes % HOUR_MIN });
}

/**
 * The badge's detail line: the time left once this run has a pace; before that (the first plantilla can take several
 * minutes) the plantilla being computed and the minutes spent on this run, so the badge visibly moves instead of
 * sitting at "calculando el tiempo restante… · 0%" and looking stuck.
 */
export function progressText(p: RunProgress, now: number): string {
  const ms = remainingMs(p, now);
  if (ms !== null || p.startedAt === null) return etaText(ms);
  const minutes = Math.max(0, Math.floor((now - p.startedAt) / MINUTE_MS));
  return t('fatal.best.recalc.working', { n: Math.min(p.done + 1, p.total), total: p.total, m: minutes });
}

const two = (n: number): string => String(n).padStart(2, '0');

/** The day as the badge names it: dd/mm/yy (local time). */
export function recalcDay(at: number): string {
  const d = new Date(at);
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${two(d.getFullYear() % 100)}`;
}
