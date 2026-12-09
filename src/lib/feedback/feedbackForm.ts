/**
 * Configuración > Reseñas: complaints, ideas and comments go to a private Tally form (only the owner of the form reads the
 * answers). The app, its version and the platform travel as hidden fields so each answer says where it came from.
 */
export const FEEDBACK_FORM_ID = 'e56Oeq';
const EMBED_BASE = 'https://tally.so/embed/';

export interface FeedbackContext { app: string; version: string | null; platform: 'desktop' | 'web' }

/** Embed URL of the form: no title (the block has its own), left aligned, height follows the content. */
export function feedbackEmbedUrl(ctx: FeedbackContext, formId: string = FEEDBACK_FORM_ID): string {
  const params = new URLSearchParams({ hideTitle: '1', alignLeft: '1', dynamicHeight: '1', app: ctx.app, platform: ctx.platform });
  if (ctx.version) params.set('version', ctx.version);
  return `${EMBED_BASE}${encodeURIComponent(formId)}?${params.toString()}`;
}
