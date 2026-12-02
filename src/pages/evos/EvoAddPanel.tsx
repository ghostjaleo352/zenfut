import type { StandardEvo } from '../../data/types';
import type { EvolvedPair } from '../../lib/evo/evoView';
import { useT } from '../../lib/i18n/useT';
import { Rich } from '../../lib/i18n/Rich';

interface Props {
  evo: StandardEvo;
  /** The eligible card picked in the table. */
  picked: EvolvedPair | null;
  onAdd?: (pair: EvolvedPair) => void;
  isAdded: (pair: EvolvedPair) => boolean;
}

/** Inside a "a tu elección" evo: the picked card and the button that saves it, evolved, in "Mis evos". */
export function EvoAddPanel({ evo, picked, onAdd, isAdded }: Props) {
  const t = useT();
  const added = picked ? isAdded(picked) : false;
  return (
    <section className="evo-mine-add panel reveal" aria-label={t('evos.add.label')}>
      {picked ? (
        <p><Rich k="evos.add.picked" params={{ name: picked.base.name, from: picked.base.rating, to: picked.evolved.rating, evo: evo.name }} /></p>
      ) : (
        <p>{t('evos.add.pick')}</p>
      )}
      {picked && onAdd && (
        <button type="button" className="pl-btn" disabled={added} onClick={() => onAdd(picked)}>
          {t(added ? 'evos.add.already' : 'evos.add.add')}
        </button>
      )}
    </section>
  );
}
