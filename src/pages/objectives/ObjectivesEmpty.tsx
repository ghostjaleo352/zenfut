import type { ObjectivesTab } from '../../lib/objectives/objectives';
import { useT } from '../../lib/i18n/useT';

interface Props {
  tab: ObjectivesTab;
  counts: Readonly<Record<ObjectivesTab, number>>;
  onTab: (tab: ObjectivesTab) => void;
}

/** Big friendly notice for an empty tab, with a shortcut to a tab that has groups. */
export function ObjectivesEmpty({ tab, counts, onTab }: Props) {
  const t = useT();
  const other = (['pending', 'new', 'done'] as const).find((k) => k !== tab && counts[k] > 0);
  return (
    <div className="obj-empty panel reveal" role="status">
      <svg className="obj-empty-icon" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="26" />
        <path d="M20 33l8 8 16-17" />
      </svg>
      <h2 className="obj-empty-title">{t(`objectives.emptyBig.${tab}.title`)}</h2>
      <p className="obj-empty-text">{t(`objectives.emptyBig.${tab}.text`)}</p>
      {other && (
        <button type="button" className="fpv-open obj-empty-btn" onClick={() => onTab(other)}>
          {t('objectives.emptyGo', { tab: t(`objectives.tabs.${other}`).toLowerCase(), n: counts[other] })} <span aria-hidden="true">→</span>
        </button>
      )}
    </div>
  );
}
