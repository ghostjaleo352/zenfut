import { useEffect, useMemo, useState } from 'react';
import { BRAND } from '../../brand';
import { IS_WEB } from '../../lib/platform/platform';
import { qrImage } from '../../lib/sync/qr';
import { formatSyncCode, generateSyncCode, normalizeSyncCode, syncLink } from '../../lib/sync/syncDoc';
import { getCloudSync, useSyncState } from '../../lib/sync/syncRuntime';
import { syncStatusText } from '../../lib/sync/syncText';
import { ConfirmBar } from '../../components/ConfirmBar';
import { t as translate } from '../../lib/i18n';
import { useT } from '../../lib/i18n/useT';

/**
 * The public address of the web app (no code): what can be shared with anyone. Not in syncDoc: the server Functions
 * share that module and cannot read the build-time brand (their deploy failed with `__BRAND__ is not defined`).
 */
const WEB_APP_URL = BRAND.siteUrl;
const NOTE_MS = 5000;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function QrCode({ text }: { text: string }) {
  const t = useT();
  const image = useMemo(() => qrImage(text), [text]);
  return (
    <svg className="sync-qr" viewBox={`0 0 ${image.size} ${image.size}`} role="img" aria-label={t('settings.sync.qrLabel')} shapeRendering="crispEdges">
      <rect width={image.size} height={image.size} fill="#fff" />
      <path d={image.path} fill="#000" />
    </svg>
  );
}

/** Configuración > Sincronización: the private code (create, paste, show with its QR, turn off) and the sync status. */
export function SyncSection() {
  const t = useT();
  const state = useSyncState();
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const sync = getCloudSync();

  useEffect(() => {
    if (!note) return undefined;
    const timer = window.setTimeout(() => setNote(null), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setNote(null);
    try { await action(); } catch (err) { setNote(err instanceof Error ? err.message : String(err)); } finally { setBusy(false); }
  };
  const activate = () => run(async () => { setRevealed(true); await sync?.setCode(generateSyncCode()); });
  const applyTyped = () => run(async () => {
    const code = normalizeSyncCode(typed);
    if (!code) throw new Error(translate('settings.sync.invalidCode'));
    setTyped('');
    await sync?.setCode(code);
  });
  const deactivate = () => run(async () => { setConfirmOff(false); setRevealed(false); await sync?.disable(); });
  const copy = async (text: string, done: string) => setNote((await copyText(text)) ? done : translate('settings.sync.copyFailed'));

  const code = state.code;
  const link = code ? syncLink(IS_WEB ? window.location.origin : WEB_APP_URL, code) : null;
  const shareUrl = IS_WEB ? `${window.location.origin}/` : WEB_APP_URL;

  return (
    <>
      <p className="updates-copy">{t('settings.sync.copy')}</p>
      <div className="updates-state sync-state" data-status={state.status}>
        <span role="status"><i aria-hidden="true" />{syncStatusText(state)}</span>
        {state.error && <small>{state.error}</small>}
      </div>

      {code === null ? (
        <>
          <div className="updates-actions">
            <button type="button" className="updates-primary" disabled={busy || !sync} onClick={() => void activate()}>{t('settings.sync.activate')}</button>
          </div>
          <p className="sync-hint">{t('settings.sync.activateHint')}</p>
          <form className="sync-paste" onSubmit={(e) => { e.preventDefault(); void applyTyped(); }}>
            <label htmlFor="sync-code-input">{t('settings.sync.haveCode')}</label>
            <div>
              <input
                id="sync-code-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters"
                spellCheck={false} placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-X"
              />
              <button type="submit" className="updates-secondary" disabled={busy || typed.trim() === ''}>{t('settings.sync.useCode')}</button>
            </div>
          </form>
        </>
      ) : (
        <>
          <p className="sync-warning" role="note">
            <strong>{t('settings.sync.warningStrong')}</strong> {t('settings.sync.warning')}
          </p>
          {revealed && link ? (
            <div className="sync-secret">
              <QrCode text={link} />
              <div>
                <code className="sync-code">{formatSyncCode(code)}</code>
                <div className="sync-buttons">
                  <button type="button" className="updates-secondary" onClick={() => void copy(code, t('settings.sync.codeCopied'))}>{t('settings.sync.copyCode')}</button>
                  <button type="button" className="updates-secondary" onClick={() => setRevealed(false)}>{t('settings.sync.hide')}</button>
                </div>
                <small>{t('settings.sync.otherDevice')}</small>
              </div>
            </div>
          ) : (
            <div className="updates-actions">
              <button type="button" className="updates-secondary" onClick={() => setRevealed(true)}>{t('settings.sync.show')}</button>
            </div>
          )}
          <div className="updates-actions">
            <button type="button" className="updates-primary" disabled={busy || state.status === 'syncing'} onClick={() => void sync?.syncNow()}>{t('settings.sync.syncNow')}</button>
            <button type="button" className="updates-secondary" disabled={busy} onClick={() => setConfirmOff(true)}>{t('settings.sync.deactivate')}</button>
          </div>
          {confirmOff && (
            <ConfirmBar
              question={t('settings.sync.deactivateQuestion')}
              confirmLabel={t('settings.sync.deactivateConfirm')} onConfirm={() => void deactivate()} onCancel={() => setConfirmOff(false)}
            />
          )}
          <p className="sync-hint">{t('settings.sync.deactivateHint')}</p>
        </>
      )}

      <div className="sync-share">
        <div><strong>{t('settings.sync.shareTitle')}</strong><span>{t('settings.sync.shareHint')}</span></div>
        <button type="button" className="updates-secondary" onClick={() => void copy(shareUrl, t('settings.sync.shareCopied'))}>{t('settings.sync.shareCopy')}</button>
      </div>
      {note && <p className="updates-message" role="status">{note}</p>}
    </>
  );
}
