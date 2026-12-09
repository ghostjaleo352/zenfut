import { useState } from 'react';
import { feedbackEmbedUrl } from '../../lib/feedback/feedbackForm';
import { IS_WEB } from '../../lib/platform/platform';
import { useAppVersion } from './AboutSection';
import { APP_NAME } from './legal';

/**
 * Configuración > Reseñas: a private form for complaints, ideas and comments. The form (and its network request) only loads
 * when the user asks for it; the answers reach the owner of the form and nobody else.
 */
export function FeedbackSection() {
  const [open, setOpen] = useState(false);
  const version = useAppVersion();
  return (
    <div className="settings-feedback">
      <p className="settings-hint">
        ¿Algo no va bien, se te ocurre una mejora o quieres dejar un comentario? Escríbelo aquí: llega directamente al creador de la app y nadie más lo ve.
      </p>
      {open ? (
        <div className="settings-feedback-frame">
          <iframe
            title="Escribir una reseña"
            src={feedbackEmbedUrl({ app: APP_NAME, version, platform: IS_WEB ? 'web' : 'desktop' })}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <button type="button" className="fpv-open settings-feedback-btn" onClick={() => setOpen(true)}>
          Escribir una reseña <span aria-hidden="true">→</span>
        </button>
      )}
    </div>
  );
}
