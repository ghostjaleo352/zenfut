import type { CSSProperties } from 'react';
import { useT } from '../../lib/i18n/useT';
import type { PageId } from '../registry';

const MOCK_PAGES: readonly PageId[] = ['home', 'generator', 'sbcs', 'draft'];

/**
 * A small mock of the app (title bar, sidebar, a panel with a heading, a button and a switch) painted with one theme:
 * data-theme on its root scopes that theme's tokens to the mock only (see styles/themes.css), the app is untouched.
 * `detailed` shows real words (large preview); the tile thumbnails use bars instead of unreadable tiny text.
 */
export function ThemeMock({ themeId, detailed = false, tokens }: { themeId: string; detailed?: boolean; tokens?: Record<string, string> }) {
  const t = useT();
  // The custom theme has no stylesheet: its tokens come inline (the [data-theme] composites still resolve from them).
  return (
    <span className={`tm${detailed ? ' tm--large' : ''}`} data-theme={themeId} style={tokens as CSSProperties | undefined} aria-hidden="true">
      <span className="tm-bar"><span className="tm-wordmark">{detailed ? 'ZENFUT' : ''}</span></span>
      <span className="tm-side">
        {MOCK_PAGES.map((id, i) => (
          <span key={id} className={`tm-nav${i === 1 ? ' on' : ''}`}>
            <span className="tm-tile" />
            {detailed ? <span className="tm-nav-label">{t(`shell.nav.${id}`)}</span> : <span className="tm-line" />}
          </span>
        ))}
      </span>
      <span className="tm-main">
        <span className="tm-panel">
          <span className="tm-kicker">{detailed ? t('settings.appearance.mock.previewKicker') : ''}</span>
          <span className="tm-heading">{detailed ? t('settings.appearance.mock.heading') : ''}</span>
          {detailed ? <span className="tm-copy">{t('settings.appearance.mock.copy')}</span> : <span className="tm-line tm-line--copy" />}
          <span className="tm-row">
            <span className="tm-btn tm-btn--solid">{detailed ? t('settings.appearance.mock.generate') : ''}</span>
            <span className="tm-btn">{detailed ? t('settings.appearance.mock.options') : ''}</span>
            <span className="tm-switch"><i /></span>
          </span>
        </span>
      </span>
    </span>
  );
}
