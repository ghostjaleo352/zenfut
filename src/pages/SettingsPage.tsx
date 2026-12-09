import type { ReactNode } from 'react';
import { IS_WEB } from '../lib/platform/platform';
import { getCloudSync } from '../lib/sync/syncRuntime';
import { useT } from '../lib/i18n/useT';
import { visibleSettingsSections, type SettingsSectionDef, type SettingsSectionId } from './settings/sections';
import { UpdatesSection, type UpdateControls } from './settings/UpdatesSection';
import { SyncSection } from './settings/SyncSection';
import { AboutSection } from './settings/AboutSection';
import { AppearanceSection } from './settings/AppearanceSection';
import { FeedbackSection } from './settings/FeedbackSection';
import { LanguageSection } from './settings/LanguageSection';
import './settings/settings.css';

interface Props {
  updates: UpdateControls;
}

/** The body of each block. A new block = an entry in sections.ts plus its view here. */
const SECTION_VIEWS: Record<SettingsSectionId, (props: Props) => ReactNode> = {
  appearance: () => <AppearanceSection />,
  language: () => <LanguageSection />,
  updates: ({ updates }) => <UpdatesSection {...updates} />,
  sync: () => <SyncSection />,
  feedback: () => <FeedbackSection />,
  about: () => <AboutSection />,
};

function SettingsBlock({ def, children }: { def: SettingsSectionDef; children: ReactNode }) {
  const headingId = `settings-${def.id}-title`;
  return (
    <section className="settings-block panel reveal" aria-labelledby={headingId}>
      <header className="settings-block-head">
        <p className="updates-kicker">{def.kicker}</p>
        <h2 id={headingId}>{def.title}</h2>
      </header>
      {children}
    </section>
  );
}

/** Configuración: the app's settings and information, one block per topic (see sections.ts). */
export function SettingsPage(props: Props) {
  const t = useT();
  const sections = visibleSettingsSections({ desktop: !IS_WEB && Boolean(window.zenfut), sync: getCloudSync() !== null });
  return (
    <section className="settings-page">
      <header className="gen-head reveal">
        <h1 className="page-title">{t('settings.title')}</h1>
        <p className="gen-sub">{t('settings.subtitle')}</p>
      </header>
      <div className="settings-list">
        {sections.map((def) => <SettingsBlock key={def.id} def={def}>{SECTION_VIEWS[def.id](props)}</SettingsBlock>)}
      </div>
    </section>
  );
}
