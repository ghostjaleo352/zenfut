import { t } from '../lib/i18n';
import type { PageId } from './registry';

/** Name of a section in the navigation, in the interface language ("Cartas LTM" / "LTM cards"). */
export const pageLabel = (id: PageId): string => t(`shell.nav.${id}`);

type ShortId = keyof typeof import('../lib/i18n/messages/es').es.shell.navShort;

/** Label of the phone's bottom tab bar ("LTM", "Evos", "Ajustes"); the full name for sections without a short one. */
export function pageShortLabel(id: PageId): string {
  const shortIds: readonly PageId[] = ['ltm', 'evos', 'settings'] satisfies readonly ShortId[];
  return shortIds.includes(id) ? t(`shell.navShort.${id as ShortId}`) : pageLabel(id);
}
