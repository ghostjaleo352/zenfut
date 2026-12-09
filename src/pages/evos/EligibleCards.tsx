import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { DataBundle, Player } from '../../data/types';
import {
  activeFilterCount, buildIndex, EMPTY_FILTERS, filterPlayers, statBounds, type IndexedPlayer, type PlayerFilters,
} from '../../lib/cards/playerFilters';
import { DEFAULT_SORT, nextSort, sortTable, type SortState, type TableSortKey } from '../../lib/cards/playerTable';
import { PlayersTable } from '../players/PlayersTable';
import { PlayersToolbar } from '../players/PlayersToolbar';
import { useT } from '../../lib/i18n/useT';
import { Rich } from '../../lib/i18n/Rich';
import { formatNumber } from '../../lib/i18n';

interface Props {
  /** Cards that meet the evolution's requirements: the ONLY base set; user filters narrow it further. */
  eligible: Player[];
  selectedId: string | null;
  onPick: (card: Player) => void;
  data: DataBundle;
}

/** Eligible cards: evolution requirements first, then the usual player filters on that subset. */
export function EligibleCards({ eligible, selectedId, onPick, data }: Props) {
  const t = useT();
  const [filters, setFilters] = useState<PlayerFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const [searchKey, setSearchKey] = useState(0);

  const index = useMemo(() => buildIndex(eligible, data.lookups), [eligible, data.lookups]);
  const bounds = useMemo(() => statBounds(eligible.length ? eligible : data.players), [eligible, data.players]);
  const deferredFilters = useDeferredValue(filters);
  const deferredSort = useDeferredValue(sort);
  const sorted = useMemo(() => sortTable(index, deferredSort.key, deferredSort.dir), [index, deferredSort]);
  const rows = useMemo(() => filterPlayers(sorted, deferredFilters), [sorted, deferredFilters]);
  const stale = deferredFilters !== filters || deferredSort !== sort;
  const activeCount = activeFilterCount(filters, bounds);

  const patch = useCallback((change: Partial<PlayerFilters>) => setFilters((f) => ({ ...f, ...change })), []);
  const clear = useCallback(() => { setFilters(EMPTY_FILTERS); setSearchKey((k) => k + 1); }, []);
  const handleSort = useCallback((key: TableSortKey) => setSort((s) => nextSort(s, key)), []);
  const open = useCallback((entry: IndexedPlayer) => onPick(entry.p), [onPick]);

  return (
    <section className="evo-eligible" aria-labelledby="evo-el-title">
      <div className="evo-el-head">
        <h2 id="evo-el-title" className="gen-h2">{t('evos.eligibleTable.title')}</h2>
        <p className="pl-count" role="status" aria-live="polite">
          <Rich k="players.count" count={rows.length} />
          {rows.length !== eligible.length && <span>{t('evos.eligibleTable.ofEligible', { n: formatNumber(eligible.length) })}</span>}
        </p>
        <p className="evo-el-hint">{t('evos.eligibleTable.hint')}</p>
        <button type="button" className="pl-btn pl-clear" disabled={activeCount === 0} onClick={clear}>
          {activeCount > 0 ? t('players.clearFiltersCount', { n: activeCount }) : t('players.clearFilters')}
        </button>
      </div>
      <PlayersToolbar filters={filters} onPatch={patch} lookups={data.lookups} bounds={bounds} searchKey={searchKey} players={eligible} />
      <div className="evo-el-table">
        <PlayersTable
          rows={rows} cardStyles={data.cardStyles} sort={sort} onSort={handleSort} stale={stale}
          selectedId={selectedId} onOpen={open} onClearFilters={clear}
        />
      </div>
    </section>
  );
}
