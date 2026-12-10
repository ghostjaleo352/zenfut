import { useT } from '../../lib/i18n/useT';
import { FEEDBACK_URL } from '../../lib/feedback/feedbackLink';

/**
 * Configuración > Comentarios: complaints, ideas and comments go to a new issue in the app's GitHub repository (public, needs a
 * GitHub account). The link opens in the system browser (the desktop window only lets this one address out).
 */
export function FeedbackSection() {
  const t = useT();
  return (
    <div className="settings-feedback">
      <p className="settings-hint">{t('settings.feedback.copy')}</p>
      <a className="fpv-open settings-feedback-btn" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
        {t('settings.feedback.write')} <span aria-hidden="true">→</span>
      </a>
      <p className="settings-hint settings-feedback-note">{t('settings.feedback.note')}</p>
    </div>
  );
}
