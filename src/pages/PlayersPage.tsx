import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { DataBundle } from '../data/types';
import {
  activeFilterCount, buildIndex, EMPTY_FILTERS, filterPlayers, statBounds, type IndexedPlayer, type PlayerFilters,
} from '../lib/cards/playerFilters';
import { useCardFlight } from '../lib/motion/useCardFlight';
import { DEFAULT_SORT, nextSort, sortTable, type SortState, type TableSortKey } from '../lib/cards/playerTable';
import { PlayerDetail } from './players/PlayerDetail';
import { PlayersTable } from './players/PlayersTable';
import { PlayersCardGrid } from './players/PlayersCardGrid';
import { BRAND } from '../brand';
import { browserStorage, readStored, writeStoredText } from '../lib/storage/browserStorage';
import { PlayersToolbar } from './players/PlayersToolbar';
import '../styles/players.css';
import { useT } from '../lib/i18n/useT';
import { Rich } from '../lib/i18n/Rich';
import { formatNumber } from '../lib/i18n';

type PlayersView = 'table' | 'cards';
/** The view the user chose last (a device preference, like the theme); the table when nothing is saved. */
const VIEW_KEY = `${BRAND.storagePrefix}.playersView`;
const readView = (): PlayersView => readStored(browserStorage(), VIEW_KEY, (raw) => (raw === 'cards' ? 'cards' : 'table'), 'table');

/**
 * Full player list: search, chip filters, sortable virtualised table (or, with the switch at the top right, the same list
 * as big cards) and a centred player sheet.
 */
export function PlayersPage({ data }: { data: DataBundle }) {
  const t = useT();
  const [filters, setFilters] = useState<PlayerFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const [selected, setSelected] = useState<IndexedPlayer | null>(null);
  const [searchKey, setSearchKey] = useState(0);
  const [view, setView] = useState<PlayersView>(readView);
  const chooseView = (next: PlayersView) => { setView(next); writeStoredText(browserStorage(), VIEW_KEY, next); };

  const index = useMemo(() => buildIndex(data.players, data.lookups), [data.players, data.lookups]);
  const bounds = useMemo(() => statBounds(data.players), [data.players]);

  // Typing / clicking stays instant: the heavy list work runs on deferred copies of the state.
  const deferredFilters = useDeferredValue(filters);
  const deferredSort = useDeferredValue(sort);
  // Sort the whole index only when the sort changes; filtering keeps that order.
  const sortedIndex = useMemo(() => sortTable(index, deferredSort.key, deferredSort.dir), [index, deferredSort]);
  const rows = useMemo(() => filterPlayers(sortedIndex, deferredFilters), [sortedIndex, deferredFilters]);
  const stale = deferredFilters !== filters || deferredSort !== sort;
  const activeCount = activeFilterCount(filters, bounds);

  const patchFilters = useCallback((patch: Partial<PlayerFilters>) => setFilters((f) => ({ ...f, ...patch })), []);
  const clearFilters = useCallback(() => { setFilters(EMPTY_FILTERS); setSearchKey((k) => k + 1); }, []);
  const handleSort = useCallback((key: TableSortKey) => setSort((s) => nextSort(s, key)), []);
  const { launch } = useCardFlight();
  const openDetail = useCallback((entry: IndexedPlayer, row: HTMLElement) => launch(() => setSelected(entry), row), [launch]);
  const closeDetail = useCallback(() => setSelected(null), []);

  return (
    <section className="players-page">
      <div className="pl-titlebar reveal">
        <h1 className="page-title">{t('players.title')}</h1>
        <p className="pl-count" role="status" aria-live="polite">
          <Rich k="players.count" count={rows.length} />
          {rows.length !== data.players.length && <span>{t('players.ofTotal', { total: formatNumber(data.players.length) })}</span>}
        </p>
        <button type="button" className="pl-btn pl-clear" disabled={activeCount === 0} onClick={clearFilters}>
          {activeCount > 0 ? t('players.clearFiltersCount', { n: activeCount }) : t('players.clearFilters')}
        </button>
        <div className="pl-view" role="group" aria-label={t('players.viewLabel')}>
          {(['table', 'cards'] as const).map((v) => (
            <button key={v} type="button" className={view === v ? 'on' : undefined} aria-pressed={view === v} onClick={() => chooseView(v)}>
              {v === 'table'
                ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12M2 8h12M2 12.5h12" /></svg>
                : <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="6.5" rx="1" /><rect x="9" y="2" width="5" height="6.5" rx="1" /><rect x="2" y="10" width="5" height="4" rx="1" /><rect x="9" y="10" width="5" height="4" rx="1" /></svg>}
              {t(v === 'table' ? 'players.viewTable' : 'players.viewCards')}
            </button>
          ))}
        </div>
      </div>

      <PlayersToolbar filters={filters} onPatch={patchFilters} lookups={data.lookups} bounds={bounds} searchKey={searchKey} players={data.players} />

      {view === 'table' ? (
        <PlayersTable
          rows={rows} cardStyles={data.cardStyles} sort={sort} onSort={handleSort} stale={stale}
          selectedId={selected?.p.id ?? null} onOpen={openDetail} onClearFilters={clearFilters}
        />
      ) : (
        <PlayersCardGrid
          rows={rows} cardStyles={data.cardStyles} stale={stale}
          selectedId={selected?.p.id ?? null} onOpen={openDetail} onClearFilters={clearFilters}
        />
      )}

      {selected && (
        <PlayerDetail entry={selected} cardStyle={data.cardStyles[selected.p.cardBg]} onClose={closeDetail} />
      )}
    </section>
  );
}
