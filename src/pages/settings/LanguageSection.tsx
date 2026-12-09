import { useRef, useState, type KeyboardEvent } from 'react';
import { LOCALES, saveLocalePreference, setLocale, t as translate, type Locale } from '../../lib/i18n';
import { useT } from '../../lib/i18n/useT';
import { browserStorage } from '../../lib/storage/browserStorage';
import { nextThemeIndex } from './themeGrid';

/** Each language is named in itself, so it can be found whatever the current language is. */
const NATIVE_NAME: Readonly<Record<Locale, string>> = { es: 'Español', en: 'English' };

/**
 * Configuración > Idioma: Español / English as a radio group (arrow keys move and choose, like the theme picker). The
 * choice applies at once, without reloading, and is saved on this device.
 */
export function LanguageSection() {
  const t = useT();
  const locale = t.locale;
  const [message, setMessage] = useState<string | null>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);

  const choose = (next: Locale) => {
    if (next === locale) return;
    const saved = saveLocalePreference(browserStorage(), next);
    setLocale(next);
    setMessage(translate(saved ? 'settings.language.applied' : 'settings.language.notSaved', undefined, next));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const next = nextThemeIndex(e.key, LOCALES.indexOf(locale), LOCALES.length);
    if (next === null) return;
    e.preventDefault();
    choose(LOCALES[next]);
    options.current[next]?.focus();
  };

  return (
    <>
      <p className="updates-copy">{t('settings.language.copy')}</p>
      <div className="updates-actions lang-options" role="radiogroup" aria-label={t('settings.language.groupLabel')}>
        {LOCALES.map((id, i) => {
          const checked = id === locale;
          return (
            <button
              key={id}
              ref={(el) => { options.current[i] = el; }}
              type="button"
              role="radio"
              lang={id}
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={checked ? 'updates-primary' : 'updates-secondary'}
              onClick={() => choose(id)}
              onKeyDown={onKeyDown}
            >
              {NATIVE_NAME[id]}
            </button>
          );
        })}
      </div>
      {message && <p className="updates-message" role="status">{message}</p>}
    </>
  );
}
