import { PillTabs, pillPanelId, pillTabId } from '../../components/PillTabs';
import { useT } from '../../lib/i18n/useT';

export type EvoTab = 'elite' | 'standard' | 'mine';

export interface TabDef { id: EvoTab; label: string; count: number }

interface Props {
  tabs: readonly TabDef[];
  active: EvoTab;
  onSelect: (tab: EvoTab) => void;
}

const PREFIX = 'evo';
export const tabId = (id: EvoTab) => pillTabId(PREFIX, id);
export const panelId = (id: EvoTab) => pillPanelId(PREFIX, id);

/** The evolutions page tabs: label plus how many evolutions each holds. */
export function EvoTabs({ tabs, active, onSelect }: Props) {
  const t = useT();
  const labelled = tabs.map((tab) => ({ id: tab.id, label: t('evos.tabLabel', { label: tab.label, n: tab.count }) }));
  return <PillTabs idPrefix={PREFIX} ariaLabel={t('evos.tabsLabel')} tabs={labelled} active={active} onSelect={onSelect} className="evo-tabs" />;
}
