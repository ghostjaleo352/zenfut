import { Card } from '../../components/Card';
import { StatTriplet } from '../../components/StatTriplet';
import '../../styles/packs.css';
import type { DataBundle } from '../../data/types';
import { choiceEvo, evolvedCardFor, type EvoChoice, type EvoChoices } from '../../lib/evo/evoChoices';
import { useT } from '../../lib/i18n/useT';
import { Rich } from '../../lib/i18n/Rich';

const CARD_WIDTH = 110;

interface Props {
  evo: EvoChoices;
  data: DataBundle;
  /** Empty state: jump to the "a tu elección" tab. */
  onBrowse: () => void;
  /** Open the detail of a standard evo (by id) that still exists. */
  onOpenEvo: (evoId: number) => void;
}

interface CardProps { choice: EvoChoice; data: DataBundle; onRemove: () => void; onOpenEvo: (evoId: number) => void }

function MyCard({ choice, data, onRemove, onOpenEvo }: CardProps) {
  const t = useT();
  const card = evolvedCardFor(choice, data.evos, data.byId);
  const live = data.evos.standard.some((e) => e.id === choice.evoId);
  const evoName = choiceEvo(choice, data.evos)?.name ?? t('evos.mine.unknownEvo');
  return (
    <li className="evo-mine-item">
      {card ? (
        <Card player={card} style={data.cardStyles[card.cardBg]} width={CARD_WIDTH} interactive={false} />
      ) : (
        <p className="evo-mine-stale">{t('evos.mine.stale', { id: choice.cardId })}</p>
      )}
      <p className="evo-mine-name">{card?.name ?? choice.cardId}</p>
      {card && <StatTriplet att={card.att} ctl={card.ctl} def={card.def} />}
      {live ? (
        <button type="button" className="evo-mine-link" onClick={() => onOpenEvo(choice.evoId)}>{evoName}</button>
      ) : (
        <p className="evo-mine-evo">{evoName}</p>
      )}
      <button type="button" className="pl-btn" onClick={onRemove} aria-label={t('evos.mine.removeLabel', { name: card?.name ?? choice.cardId })}>{t('evos.mine.remove')}</button>
    </li>
  );
}

/** Newest first: the newest evolution, then the card added last (the list is kept in the order the cards were added). */
const newestFirst = (choices: readonly EvoChoice[]): EvoChoice[] =>
  choices.map((c, i) => ({ c, i })).sort((a, b) => b.c.evoId - a.c.evoId || b.i - a.i).map(({ c }) => c);

/** "Mis evos" tab: the evolved cards the user owns (all levels done). The generators use them besides the originals. */
export function MyEvoCards({ evo, data, onBrowse, onOpenEvo }: Props) {
  const t = useT();
  if (evo.choices.length === 0) {
    return (
      <section className="evo-mine-empty-box panel reveal">
        <h2 className="gen-h2">{t('evos.mine.emptyTitle')}</h2>
        <p><Rich k="evos.mine.emptyText" /></p>
        <button type="button" className="pl-btn" onClick={onBrowse}>{t('evos.mine.browse')}</button>
      </section>
    );
  }
  return (
    <section className="evo-mine panel reveal">
      <p className="evo-mine-note">{t('evos.mine.note')}</p>
      <ul className="evo-mine-list">
        {newestFirst(evo.choices).map((c) => (
          <MyCard key={`${c.evoId}:${c.cardId}`} choice={c} data={data} onRemove={() => evo.remove(c)} onOpenEvo={onOpenEvo} />
        ))}
      </ul>
    </section>
  );
}
