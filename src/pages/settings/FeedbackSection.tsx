import { useState } from 'react';
import { useT } from '../../lib/i18n/useT';
import { feedbackEmbedUrl } from '../../lib/feedback/feedbackForm';
import { IS_WEB } from '../../lib/platform/platform';
import { useAppVersion } from './AboutSection';
import { APP_NAME } from './legal';

/**
 * Configuración > Reseñas: a private form for complaints, ideas and comments. The form (and its network request) only loads
 * when the user asks for it; the answers reach the owner of the form and nobody else.
 */
export function FeedbackSection() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const version = useAppVersion();
  return (
    <div className="settings-feedback">
      <p className="settings-hint">
        {t('settings.feedback.copy')}
      </p>
      {open ? (
        <div className="settings-feedback-frame">
          <iframe
            title={t('settings.feedback.frameTitle')}
            src={feedbackEmbedUrl({ app: APP_NAME, version, platform: IS_WEB ? 'web' : 'desktop' })}
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
          />
        </div>
      ) : (
        <button type="button" className="fpv-open settings-feedback-btn" onClick={() => setOpen(true)}>
          {t('settings.feedback.write')} <span aria-hidden="true">→</span>
        </button>
      )}
    </div>
  );
}
