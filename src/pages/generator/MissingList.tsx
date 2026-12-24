import { useMemo, useState } from 'react';
import type { CardStyle, Player } from '../../data/types';
import { resolveMissing } from '../../lib/generator/missingView';
import { MissingRow } from './MissingRow';
import { useT } from '../../lib/i18n/useT';

const LIST_PAGE = 60;

interface Props {
  ids: readonly string[];
  byId: ReadonlyMap<string, Player>;
  cardStyles: Record<string, CardStyle>;
  onRemove: (ids: readonly string[]) => void;
  onClear: () => void;
  /** Edits not saved yet: "Guardar" applies them (the Fatal squads are recomputed only then). */
  dirty: boolean;
  onSave: () => void;
}

/** "Tus cartas faltantes (N)": the marked cards with "Quitar" each and "Vaciar lista" (asks before emptying). */
export function MissingList({ ids, byId, cardStyles, onRemove, onClear, dirty, onSave }: Props) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [shown, setShown] = useState(LIST_PAGE);
  const { cards, unknown } = useMemo(() => resolveMissing(ids, byId), [ids, byId]);

  return (
    <section className="mc-block panel" aria-label={t('generator.missing.listLabel')}>
      <header className="mc-head">
        <h2 className="gen-h2">{t('generator.missing.listTitle', { n: ids.length })}</h2>
        {dirty && <span className="mc-unsaved" role="status">{t('generator.missing.unsaved')}</span>}
        <button type="button" className="mc-save" disabled={!dirty} onClick={onSave}>{t('generator.missing.save')}</button>
        {ids.length > 0 && !confirming && <button type="button" className="mc-ghost" onClick={() => setConfirming(true)}>{t('generator.missing.empty')}</button>}
        {confirming && (
          <span className="mc-confirm" role="alert">
            {t('generator.missing.confirmClear', { n: ids.length })}
            <button type="button" className="mc-danger" onClick={() => { onClear(); setConfirming(false); }}>{t('generator.missing.confirmClearYes')}</button>
            <button type="button" className="mc-ghost" onClick={() => setConfirming(false)}>{t('common.cancel')}</button>
          </span>
        )}
      </header>
      {ids.length === 0 ? (
        <p className="mc-empty">{t('generator.missing.none')}</p>
      ) : (
        <>
          <ul className="mc-list">
            {cards.slice(0, shown).map((c) => (
              <MissingRow key={c.id} card={c} style={cardStyles[c.cardBg]} missing actionLabel={t('generator.missing.remove')} onAction={(card) => onRemove([card.id])} />
            ))}
            {shown >= cards.length && unknown.map((id) => (
              <li key={id} className="mc-row on">
                <span className="mc-info"><b className="mc-name">{t('generator.missing.unknownCard', { id })}</b><small>{t('generator.missing.gone')}</small></span>
                <button type="button" className="mc-toggle on" aria-label={t('generator.missing.removeCard', { id })} onClick={() => onRemove([id])}>{t('generator.missing.remove')}</button>
              </li>
            ))}
          </ul>
          {shown < cards.length && (
            <button type="button" className="mc-more" onClick={() => setShown((n) => n + LIST_PAGE)}>
              {t('generator.missing.more')} <small>{t('generator.missing.left', { n: cards.length - shown })}</small>
            </button>
          )}
        </>
      )}
    </section>
  );
}
