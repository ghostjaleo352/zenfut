import { t, type TKey } from '../i18n';
import type { ThemeDef } from './palettes';

/** Shown name of a theme: the English palette names are kept in every language, only "Oro ZENFUT" is translated. */
export function themeName(theme: ThemeDef): string {
  return theme.id === 'original' ? t('settings.themes.name.original') : theme.name;
}

/** Short mood line under the theme's name, in the interface language. */
export function themeMood(theme: ThemeDef): string {
  return t(`settings.themes.mood.${theme.id}` as TKey);
}
