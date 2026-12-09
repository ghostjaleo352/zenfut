import { t } from '../../lib/i18n';

/**
 * The blocks of the Configuración page, in display order. A new block is one entry here plus its component in
 * SettingsPage's SECTION_VIEWS; `shows` decides where it exists (desktop app, web build, sync available).
 */
export type SettingsSectionId = 'appearance' | 'language' | 'updates' | 'sync' | 'feedback' | 'about';

export interface SettingsEnv {
  /** Running inside the desktop app (the Electron bridge exists): data updates, version. */
  readonly desktop: boolean;
  /** The cloud sync started on this device (desktop with its bridge, or the web build). */
  readonly sync: boolean;
}

export interface SettingsSectionDef {
  readonly id: SettingsSectionId;
  /** Heading of the block (also its accessible name), in the interface language. */
  readonly title: string;
  /** Small uppercase line above the heading. */
  readonly kicker: string;
  readonly shows: (env: SettingsEnv) => boolean;
}

/** A block whose title and kicker are read in the current language each time they are shown. */
const section = (id: SettingsSectionId, shows: (env: SettingsEnv) => boolean): SettingsSectionDef => ({
  id,
  get title() { return t(`settings.sections.${id}.title`); },
  get kicker() { return t(`settings.sections.${id}.kicker`); },
  shows,
});

export const SETTINGS_SECTIONS: readonly SettingsSectionDef[] = [
  section('appearance', () => true),
  section('language', () => true),
  section('updates', (env) => env.desktop),
  section('sync', (env) => env.sync),
  section('feedback', () => true),
  section('about', () => true),
];

/** The blocks to show on this device, in order. */
export const visibleSettingsSections = (env: SettingsEnv): SettingsSectionDef[] => SETTINGS_SECTIONS.filter((s) => s.shows(env));
