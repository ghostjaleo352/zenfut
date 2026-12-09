import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { DataBundle, Player } from '../../data/types';
import {
  activeFilterCount, buildIndex, EMPTY_FILTERS, filterPlayers, sortPlayers, statBounds, type PlayerFilters,
} from '../../lib/cards/playerFilters';
import { idsToMark, idsToUnmark, MAX_BULK_MARK, RESULTS_PAGE } from '../../lib/generator/missingView';
import { PlayersToolbar } from '../players/PlayersToolbar';
import { MissingRow } from './MissingRow';
import { useT } from '../../lib/i18n/useT';
import { Rich } from '../../lib/i18n/Rich';
import { formatNumber } from '../../lib/i18n';

type Bulk = { kind: 'mark' | 'unmark'; ids: string[] } | null;

interface Props {
  data: DataBundle;
  missing: ReadonlySet<string>;
  onAdd: (ids: readonly string[]) => void;
  onRemove: (ids: readonly string[]) => void;
}

/** "Añadir cartas": the Players-page filters over the whole pool, a per-card toggle and bulk actions on the filtered list. */
export function MissingSearch({ data, missing, onAdd, onRemove }: Props) {
  const t = useT();
  const [filters, setFilters] = useState<PlayerFilters>(EMPTY_FILTERS);
  const [searchKey, setSearchKey] = useState(0);
  const [shown, setShown] = useState(RESULTS_PAGE);
  const [bulk, setBulk] = useState<Bulk>(null);
  const index = useMemo(() => buildIndex(data.players, data.lookups), [data.players, data.lookups]);
  // Best cards first: the ones that matter for a squad come up before the thousands of bronze ones.
  const sorted = useMemo(() => sortPlayers(index, 'rating', 'desc'), [index]);
  const bounds = useMemo(() => statBounds(data.players), [data.players]);
  const deferred = useDeferredValue(filters);
  const rows = useMemo(() => filterPlayers(sorted, deferred), [sorted, deferred]);
  const active = activeFilterCount(filters, bounds);

  const patch = useCallback((change: Partial<PlayerFilters>) => {
    setFilters((f) => ({ ...f, ...change }));
    setShown(RESULTS_PAGE);
    setBulk(null);
  }, []);
  const reset = () => { setFilters(EMPTY_FILTERS); setSearchKey((k) => k + 1); setShown(RESULTS_PAGE); setBulk(null); };
  const toggle = useCallback((card: Player) => (missing.has(card.id) ? onRemove([card.id]) : onAdd([card.id])), [missing, onAdd, onRemove]);

  const toMark = idsToMark(rows, missing);
  const toUnmark = idsToUnmark(rows, missing);
  const apply = () => {
    if (!bulk) return;
    (bulk.kind === 'mark' ? onAdd : onRemove)(bulk.ids);
    setBulk(null);
  };
  const noFilter = active === 0;

  return (
    <section className="mc-block panel" aria-label={t('generator.missing.addLabel')}>
      <h2 className="gen-h2">{t('generator.missing.addTitle')}</h2>
      <PlayersToolbar filters={filters} onPatch={patch} lookups={data.lookups} bounds={bounds} searchKey={searchKey} players={data.players} />
      <div className="mc-bulk">
        <p role="status" aria-live="polite"><Rich k="generator.missing.matching" count={rows.length} /></p>
        <button type="button" className="pl-btn" disabled={active === 0} onClick={reset}>{active > 0 ? t('players.clearFiltersCount', { n: active }) : t('players.clearFilters')}</button>
        <button type="button" className="pl-btn" disabled={noFilter || toMark.length === 0} onClick={() => setBulk({ kind: 'mark', ids: toMark })}>
          {t('generator.missing.markAll')}
        </button>
        <button type="button" className="pl-btn" disabled={noFilter || toUnmark.length === 0} onClick={() => setBulk({ kind: 'unmark', ids: toUnmark })}>
          {t('generator.missing.unmarkAll')}
        </button>
      </div>
      {bulk && (
        <p className="mc-confirm" role="alert">
          {bulk.kind === 'mark'
            ? t('generator.missing.willMark', { n: bulk.ids.length, limit: toMark.length >= MAX_BULK_MARK ? t('generator.missing.markLimit', { max: MAX_BULK_MARK }) : '' })
            : t('generator.missing.willUnmark', { n: bulk.ids.length })}
          <button type="button" className="mc-danger" onClick={apply}>{t('generator.missing.confirm')}</button>
          <button type="button" className="mc-ghost" onClick={() => setBulk(null)}>{t('common.cancel')}</button>
        </p>
      )}
      {noFilter && <p className="mc-hint">{t('generator.missing.filterHint')}</p>}
      {rows.length === 0 ? <p className="mc-empty">{t('generator.missing.noMatch')}</p> : (
        <ul className="mc-list">
          {rows.slice(0, shown).map(({ p }) => {
            const isMissing = missing.has(p.id);
            return (
              <MissingRow
                key={p.id} card={p} style={data.cardStyles[p.cardBg]} missing={isMissing}
                actionLabel={t(isMissing ? 'generator.missing.have' : 'generator.missing.dontHave')} onAction={toggle}
              />
            );
          })}
        </ul>
      )}
      {shown < rows.length && (
        <button type="button" className="mc-more" onClick={() => setShown((n) => n + RESULTS_PAGE)}>
          {t('generator.missing.more')} <small>{t('generator.missing.left', { n: formatNumber(rows.length - shown) })}</small>
        </button>
      )}
    </section>
  );
}
