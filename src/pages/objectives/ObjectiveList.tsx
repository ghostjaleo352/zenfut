import { Card } from '../../components/Card';
import type { DataBundle, ObjectiveGroup } from '../../data/types';
import { groupRewardCard, progressCount, type ObjectivesDone, type ObjectivesTab } from '../../lib/objectives/objectives';
import { useT } from '../../lib/i18n/useT';

const THUMB_WIDTH = 40;
const TABS: readonly ObjectivesTab[] = ['new', 'pending', 'done'];

interface Props {
  className?: string;
  data: DataBundle;
  tab: ObjectivesTab;
  counts: Readonly<Record<ObjectivesTab, number>>;
  groups: readonly ObjectiveGroup[];
  done: ObjectivesDone;
  selectedId: string | null;
  onTab: (tab: ObjectivesTab) => void;
  onSelect: (group: ObjectiveGroup) => void;
}

/** Tabs (Nuevos / Sin completar / Completados) and the list of objective groups with their reward card. */
export function ObjectiveList({ className, data, tab, counts, groups, done, selectedId, onTab, onSelect }: Props) {
  const t = useT();
  return (
    <nav className={`sbc-list obj-list panel ${className ?? ''}`} aria-label={t('objectives.listLabel')}>
      <div className="obj-tabs" role="tablist" aria-label={t('objectives.tabsLabel')}>
        {TABS.map((id) => (
          <button
            key={id} type="button" role="tab" aria-selected={id === tab} className={`obj-tab${id === tab ? ' on' : ''}`}
            onClick={() => onTab(id)}
          >
            {t(`objectives.tabs.${id}`)}<span className="obj-tab-n">{counts[id]}</span>
          </button>
        ))}
      </div>
      <ul className="obj-groups">
        {groups.length === 0 && <li className="sbc-empty">{t(`objectives.emptyTab.${tab}`)}</li>}
        {groups.map((g) => {
          const card = groupRewardCard(g, data.byId);
          const selected = g.id === selectedId;
          return (
            <li key={g.id}>
              <button
                type="button" className={`sbc-row obj-row${selected ? ' on' : ''}`} aria-current={selected ? 'true' : undefined}
                onClick={() => onSelect(g)}
              >
                <span className="obj-thumb">
                  {card && <Card player={card} style={data.cardStyles[card.cardBg]} width={THUMB_WIDTH} interactive={false} />}
                </span>
                <span className="sbc-row-text">
                  <span className="sbc-row-name">{g.name}</span>
                  <span className="sbc-row-sub">{g.categoryName}</span>
                </span>
                <span className="sbc-pill" title={t('objectives.doneTitle')}>{progressCount(g, done)}/{g.needed}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

