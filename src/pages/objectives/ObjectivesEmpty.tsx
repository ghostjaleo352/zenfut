import type { ObjectivesTab } from '../../lib/objectives/objectives';

interface Copy { title: string; text: string }

const COPY: Readonly<Record<ObjectivesTab, Copy>> = {
  new: { title: 'Nada nuevo por ahora', text: 'Esta semana no han salido grupos de objetivos nuevos. En cuanto lleguen aparecerán aquí.' },
  pending: { title: '¡Todo completado!', text: 'No te queda ningún grupo por terminar. Buen trabajo.' },
  done: { title: 'Aún no hay completados', text: 'Marca las tareas de un grupo a medida que las hagas y aparecerá aquí al terminarlo.' },
};
const TAB_LABEL: Readonly<Record<ObjectivesTab, string>> = { new: 'Nuevos', pending: 'Sin completar', done: 'Completados' };

interface Props {
  tab: ObjectivesTab;
  counts: Readonly<Record<ObjectivesTab, number>>;
  onTab: (tab: ObjectivesTab) => void;
}

/** Big friendly notice for an empty tab, with a shortcut to a tab that has groups. */
export function ObjectivesEmpty({ tab, counts, onTab }: Props) {
  const { title, text } = COPY[tab];
  const other = (['pending', 'new', 'done'] as const).find((t) => t !== tab && counts[t] > 0);
  return (
    <div className="obj-empty panel reveal" role="status">
      <svg className="obj-empty-icon" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="26" />
        <circle cx="32" cy="32" r="16" />
        <circle cx="32" cy="32" r="6" />
        {tab === 'pending' && <path d="M22 33l7 7 14-15" />}
      </svg>
      <h2 className="obj-empty-title">{title}</h2>
      <p className="obj-empty-text">{text}</p>
      {other && (
        <button type="button" className="fpv-open obj-empty-btn" onClick={() => onTab(other)}>
          Ver {TAB_LABEL[other].toLowerCase()} ({counts[other]}) <span aria-hidden="true">→</span>
        </button>
      )}
    </div>
  );
}
