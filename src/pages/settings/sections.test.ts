import { describe, expect, it } from 'vitest';
import { SETTINGS_SECTIONS, visibleSettingsSections } from './sections';
import { setLocale } from '../../lib/i18n';
import { MAIN_PAGES, PAGES, PINNED_PAGES } from '../registry';

const ids = (env: { desktop: boolean; sync: boolean }) => visibleSettingsSections(env).map((s) => s.id);

describe('settings sections', () => {
  it('shows appearance, language, updates, sync and about in the desktop app with sync', () => {
    expect(ids({ desktop: true, sync: true })).toEqual(['appearance', 'language', 'updates', 'sync', 'feedback', 'about']);
  });

  it('hides the data updates in the web build (desktop only) but keeps appearance, sync and about', () => {
    expect(ids({ desktop: false, sync: true })).toEqual(['appearance', 'language', 'sync', 'feedback', 'about']);
  });

  it('hides sync where it does not exist and always keeps appearance and about', () => {
    expect(ids({ desktop: true, sync: false })).toEqual(['appearance', 'language', 'updates', 'feedback', 'about']);
    expect(ids({ desktop: false, sync: false })).toEqual(['appearance', 'language', 'feedback', 'about']);
  });

  it('puts the theme picker (Apariencia) first', () => {
    expect(SETTINGS_SECTIONS[0]).toMatchObject({ id: 'appearance', title: 'Apariencia' });
  });

  it('shows the titles in the interface language', () => {
    setLocale('en', null);
    try {
      expect(SETTINGS_SECTIONS.map((s) => s.title)).toEqual(['Appearance', 'Language', 'Updates', 'Sync', 'Feedback', 'About']);
    } finally {
      setLocale('es', null);
    }
    expect(SETTINGS_SECTIONS[1]).toMatchObject({ id: 'language', title: 'Idioma' });
  });

  it('has unique ids and a title for every block', () => {
    const all = SETTINGS_SECTIONS.map((s) => s.id);
    expect(new Set(all).size).toBe(all.length);
    for (const s of SETTINGS_SECTIONS) expect(s.title.length).toBeGreaterThan(0);
  });
});

describe('settings page in the navigation', () => {
  it('is the last page and is pinned to the bottom of the sidebar', () => {
    expect(PAGES.at(-1)?.id).toBe('settings');
    expect(PINNED_PAGES.map((p) => p.id)).toEqual(['settings']);
    expect(MAIN_PAGES.some((p) => p.id === 'settings')).toBe(false);
    expect(MAIN_PAGES.length + PINNED_PAGES.length).toBe(PAGES.length);
  });
});
