import type { DataBundle } from '../../data/types';
import { useMissingDraft } from '../../lib/generator/missingCards';
import { MissingList } from './MissingList';
import { MissingSearch } from './MissingSearch';
import '../../styles/players.css';
import '../../styles/missingCards.css';
import { Rich } from '../../lib/i18n/Rich';

/** Cartas faltantes: the cards the user does not own. The generators never use them; the SBC solver still does. */
export function MissingCardsTab({ data }: { data: DataBundle }) {
  const missing = useMissingDraft();
  return (
    <div className="mc-page">
      <p className="mc-note panel"><Rich k="generator.missing.note" /></p>
      <MissingList ids={missing.ids} byId={data.byId} cardStyles={data.cardStyles} onRemove={missing.remove} onClear={missing.clear}
        dirty={missing.dirty} onSave={missing.save}
      />
      <MissingSearch data={data} missing={missing.set} onAdd={missing.add} onRemove={missing.remove} />
    </div>
  );
}
