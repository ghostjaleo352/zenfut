import { useEffect, useState } from 'react';
import { useT } from '../lib/i18n/useT';
import '../styles/appUpdate.css';

/**
 * A newer version of the app (electron/appUpdate.cjs via main.cjs): its download progress, then "Actualizar ahora"
 * (installs silently and reopens the app) or "Al cerrar la app". Nothing in the web build or with an older bridge.
 */
export function AppUpdateNotice() {
  const t = useT();
  const [state, setState] = useState<AppUpdateState>({ status: 'idle' });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const bridge = window.zenfut?.appUpdate;
    if (!bridge) return undefined;
    let alive = true;
    bridge.status().then((s) => { if (alive) setState(s); }).catch(() => undefined);
    const off = bridge.onChange((s) => setState(s));
    return () => { alive = false; off(); };
  }, []);

  if (state.status === 'idle') return null;
  const install = (when: 'now' | 'quit') => {
    setFailed(false);
    window.zenfut?.appUpdate?.install(when).then((ok) => setFailed(!ok)).catch(() => setFailed(true));
  };

  let body;
  if (state.status === 'downloading') {
    body = <p className="appupd-text">{t('shell.appUpdate.downloading', { version: state.version, percent: Math.round(state.progress * 100) })}</p>;
  } else if (state.status === 'installing') {
    body = <p className="appupd-text">{t('shell.appUpdate.installing', { version: state.version })}</p>;
  } else {
    body = (
      <>
        <p className="appupd-text">{t('shell.appUpdate.ready', { version: state.version })}</p>
        {state.onQuit && <p className="appupd-note">{t('shell.appUpdate.willInstall')}</p>}
        {failed && <p className="appupd-note appupd-fail" role="alert">{t('shell.appUpdate.failed')}</p>}
        <div className="appupd-actions">
          <button type="button" className="appupd-now" onClick={() => install('now')}>{t('shell.appUpdate.now')}</button>
          {!state.onQuit && <button type="button" className="appupd-later" onClick={() => install('quit')}>{t('shell.appUpdate.onQuit')}</button>}
        </div>
      </>
    );
  }
  return (
    <aside className="appupd" role="status" aria-label={t('shell.appUpdate.label')}>
      <b className="appupd-title">{t('shell.appUpdate.label')}</b>
      {body}
      {state.status === 'downloading' && (
        <span className="appupd-bar" aria-hidden="true"><i style={{ transform: `scaleX(${state.progress})` }} /></span>
      )}
    </aside>
  );
}
