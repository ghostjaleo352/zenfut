import { t } from '../../lib/i18n';

/**
 * Visible name and legal texts of the app (Configuración > Acerca de, the sidebar footer). The visible name is fixed:
 * BRAND.productName is the build's internal name (installer, userData folder), not the name shown to the user.
 * The texts are functions: they are read in the interface language each time they are shown.
 */
export const APP_NAME = 'ZENFUT';
export const COPYRIGHT_SHORT = `© 2026 ${APP_NAME}`;
export const copyrightLine = (): string => t('settings.about.copyright', { app: APP_NAME });
export const licenceText = (): string => t('settings.about.licence');
/** Credit to the game the cards, designs and images come from (its name lives in the private brand file); null without one. */
export function gameCreditText(gameName: string | undefined): string | null {
  const name = gameName?.trim();
  return name ? t('settings.about.credit', { game: name, app: APP_NAME }) : null;
}
export const disclaimerText = (): string => t('settings.about.disclaimer', { app: APP_NAME });
