import { useEffect, useState } from 'react';
import { BRAND } from '../../brand';
import { useT } from '../../lib/i18n/useT';
import { APP_NAME, copyrightLine, disclaimerText, gameCreditText, licenceText } from './legal';

/** The running app's version, asked to the main process (desktop only; null in the web build or while unknown). */
export function useAppVersion(): string | null {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    window.zenfut?.appVersion()
      .then((v) => { if (!cancelled) setVersion(typeof v === 'string' && v !== '' ? v : null); })
      .catch(() => { if (!cancelled) setVersion(null); });
    return () => { cancelled = true; };
  }, []);
  return version;
}

/** Configuración > Acerca de: name, version, copyright, licence and the non-affiliation notice. */
export function AboutSection() {
  const t = useT();
  const version = useAppVersion();
  const credit = gameCreditText(BRAND.gameName);
  return (
    <>
      <dl className="settings-facts">
        <div><dt>{t('settings.about.app')}</dt><dd className="settings-app-name">{APP_NAME}</dd></div>
        {version && <div><dt>{t('settings.about.version')}</dt><dd>{version}</dd></div>}
      </dl>
      <div className="settings-legal">
        <p className="settings-copyright">{copyrightLine()}</p>
        <p>{licenceText()}</p>
        {credit && <p className="settings-credit">{credit}</p>}
        <p>{disclaimerText()}</p>
      </div>
    </>
  );
}
