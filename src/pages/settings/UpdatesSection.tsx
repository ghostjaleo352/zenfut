import { useState } from 'react';
import type { RunResult } from '../../updater/runner';
import { resultText, type ScheduleInfo, type UpdateStatus } from '../../lib/updates/updates';
import { CHECK_TIMES_UTC } from '../../updater/schedule';
import { ConfirmBar } from '../../components/ConfirmBar';
import { formatDate, t } from '../../lib/i18n';
import { useT } from '../../lib/i18n/useT';

/** The scheduled run times (UTC, see CHECK_TIMES_UTC) in this PC's local time, earliest first: "10:00 y 22:30". */
function scheduleTimes(): string {
  return CHECK_TIMES_UTC.map((time) => {
    const [h, m] = time.split(':').map(Number);
    const at = new Date();
    at.setUTCHours(h, m, 0, 0);
    return formatDate(at, { hour: '2-digit', minute: '2-digit' });
  }).sort().join(t('settings.updates.timesJoin'));
}

const CHECK_TIME: Intl.DateTimeFormatOptions = { dateStyle: 'short', timeStyle: 'short' };

/** What the Actualizaciones block needs from App (which owns the update status and schedule). */
export interface UpdateControls {
  status: UpdateStatus | null;
  schedule: ScheduleInfo | null;
  onRun: () => Promise<RunResult | null>;
  onRollback: () => Promise<void>;
  onSchedule: (enabled: boolean) => Promise<void>;
}

/** Configuración > Actualizaciones: look for new data now, the twice-a-day schedule, go back to the previous data. */
export function UpdatesSection({ status, schedule, onRun, onRollback, onSchedule }: UpdateControls) {
  const t = useT();
  const [busy, setBusy] = useState<'run' | 'rollback' | 'schedule' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmRollback, setConfirmRollback] = useState(false);

  const run = async () => {
    setBusy('run'); setMessage(null);
    try { const result = await onRun(); if (result) setMessage(resultText(result)); }
    catch (err) { setMessage(t('shell.app.updateFailed', { error: err instanceof Error ? err.message : String(err) })); }
    finally { setBusy(null); }
  };
  const rollback = async () => {
    setConfirmRollback(false);
    setBusy('rollback'); setMessage(null);
    try { await onRollback(); setMessage(t('settings.updates.rolledBack')); }
    catch (err) { setMessage(t('settings.updates.rollbackFailed', { error: err instanceof Error ? err.message : String(err) })); }
    finally { setBusy(null); }
  };
  const toggle = async () => {
    if (!schedule) return;
    setBusy('schedule'); setMessage(null);
    try { await onSchedule(!schedule.enabled); }
    catch (err) { setMessage(t('settings.updates.scheduleFailed', { error: err instanceof Error ? err.message : String(err) })); }
    finally { setBusy(null); }
  };

  return (
    <>
      <p className="updates-copy">{t('settings.updates.copy')}</p>
      <div className="updates-state">
        <span>{t(status?.active ? 'settings.updates.usingDownloaded' : 'settings.updates.usingInstalled')}</span>
        {status?.lastCheck && <small>{t('settings.updates.lastCheck', { when: formatDate(new Date(status.lastCheck), CHECK_TIME) })}</small>}
      </div>
      <div className="updates-actions">
        <button type="button" className="updates-primary" disabled={busy !== null || !window.zenfut} onClick={run}>{t(busy === 'run' ? 'settings.updates.searching' : 'settings.updates.search')}</button>
        <button type="button" className="updates-secondary" disabled={busy !== null || !status?.active || !window.zenfut} onClick={() => setConfirmRollback(true)}>{t(busy === 'rollback' ? 'settings.updates.rollingBack' : 'settings.updates.rollback')}</button>
      </div>
      {confirmRollback && (
        <ConfirmBar
          question={t('settings.updates.rollbackQuestion')}
          confirmLabel={t('settings.updates.rollbackConfirm')} onConfirm={() => void rollback()} onCancel={() => setConfirmRollback(false)}
        />
      )}
      <div className="updates-schedule">
        <div>
          <strong id="updates-schedule-label">{t('settings.updates.scheduleLabel', { times: scheduleTimes() })}</strong>
          <span id="updates-schedule-hint">{t('settings.updates.scheduleHint')}</span>
        </div>
        {schedule?.supported
          ? (
            <button
              type="button" className={`updates-switch${schedule.enabled ? ' on' : ''}`} role="switch" aria-checked={schedule.enabled}
              aria-labelledby="updates-schedule-label" aria-describedby="updates-schedule-hint" disabled={busy !== null} onClick={toggle}
            ><i /></button>
          )
          : <small>{t('settings.updates.scheduleUnsupported')}</small>}
      </div>
      {(message || schedule?.error) && <p className="updates-message" role="status">{schedule?.error ?? message}</p>}
    </>
  );
}
