import type { RunResult, UpdateState } from '../../updater/runner';
import type { Changes } from '../../updater/buildUpdate';
import { formatDate, t, tn } from '../i18n';

/** Daily data update, as the window sees it (bridge in electron/preload.cjs). */
/** fatalPending: the default Fatal squads of the data in use are still being computed by the main process. */
export type UpdateStatus = UpdateState & { active: boolean; fatalPending?: boolean };
export interface ScheduleInfo { supported: boolean; enabled: boolean; error?: string | null }
/** sbcSolutions: the main process has just (re)written sbc_solutions.json of the data in use (electron/sbcPrecompute.cjs). */
export interface UpdateEvent { result: RunResult | null; status: UpdateStatus; sbcSolutions?: boolean }
export interface UpdatesBridge {
  status(): Promise<UpdateStatus>;
  run(): Promise<RunResult>;
  rollback(): Promise<UpdateStatus>;
  onChange(cb: (e: UpdateEvent) => void): () => void;
  getSchedule(): Promise<ScheduleInfo>;
  setSchedule(enabled: boolean): Promise<ScheduleInfo>;
}

const WHEN: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };

/** "25/10 20:03" (local time). */
export const formatWhen = (iso: string): string => formatDate(new Date(iso), WHEN).replace(',', '');

export function footerText(s: UpdateStatus | null): string {
  if (!s) return t('settings.updates.footer');
  if (s.active && s.lastUpdate) return t('settings.updates.footerUpdated', { when: formatWhen(s.lastUpdate.at) });
  return t('settings.updates.footerInstalled');
}

/**
 * "12 cartas nuevas · 1 grupo de SBC nuevo" in the interface language. The same text as updater/buildUpdate.ts
 * changeSummary (made in the main process, always Spanish), rebuilt here from the counts so English shows English.
 */
export function changeSummaryText(c: Changes): string {
  const parts = [
    c.newCards.length && tn('settings.changes.newCards', c.newCards.length),
    c.changedCards && tn('settings.changes.changedCards', c.changedCards),
    c.newGroups.length && tn('settings.changes.newGroups', c.newGroups.length),
    c.changedGroups.length && tn('settings.changes.changedGroups', c.changedGroups.length),
    c.newEvos.length && tn('settings.changes.newEvos', c.newEvos.length),
    c.newEvosStandard.length && tn('settings.changes.newEvosStandard', c.newEvosStandard.length),
    c.newObjectives.length && tn('settings.changes.newObjectives', c.newObjectives.length),
    c.changedObjectives.length && tn('settings.changes.changedObjectives', c.changedObjectives.length),
    c.fatalChanged && t('settings.changes.fatal'),
    c.newRarities.length && tn('settings.changes.newRarities', c.newRarities.length),
    c.gameVersion && t('settings.changes.gameVersion', { version: c.gameVersion }),
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : t('settings.changes.none');
}

export function resultText(r: RunResult): string {
  if (r.status === 'updated') return t('settings.updates.resultUpdated', { summary: r.changes ? changeSummaryText(r.changes) : r.summary });
  if (r.status === 'unchanged') return t('settings.updates.resultUnchanged');
  // Errors come from the main process / updater core, which writes them in Spanish.
  return r.errors[0] ?? r.summary;
}

/** The data in use changed after the window loaded it (an update arrived or was undone): offer to reload. */
export const needsReload = (loaded: UpdateStatus | null, now: UpdateStatus): boolean =>
  loaded !== null && (loaded.active !== now.active || (now.active && loaded.current !== now.current));

/** SBC solutions of the version already loaded were computed in the background: the page fetches the file (no reload). */
export const sbcSolutionsArrived = (loaded: UpdateStatus | null, event: UpdateEvent): boolean =>
  event.sbcSolutions === true && !needsReload(loaded, event.status);

/** The default Fatal squads of the version already loaded have just been computed: the page fetches them (no reload). */
export const fatalSquadsArrived = (loaded: UpdateStatus | null, now: UpdateStatus): boolean =>
  loaded !== null && loaded.fatalPending === true && now.fatalPending !== true && !needsReload(loaded, now);
