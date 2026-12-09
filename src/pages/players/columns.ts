import type { TableSortKey } from '../../lib/cards/playerTable';
import { t, type TKey } from '../../lib/i18n';

export type ColumnGroup = 'info' | 'fc' | 'mf' | 'origin';

export interface ColumnDef {
  key: TableSortKey;
  /** Header text, in the interface language. */
  readonly label: string;
  /** Tooltip / accessible description of the column. */
  readonly title: string;
  group: ColumnGroup;
  /** Horizontal alignment of header and cells. */
  align: 'left' | 'center';
}

/** A column whose label and title are read in the interface language each time they are shown. */
const column = (key: TableSortKey, group: ColumnGroup, align: ColumnDef['align']): ColumnDef => ({
  key, group, align,
  get label() { return t(`players.columns.${key}.label` as TKey); },
  get title() { return t(`players.columns.${key}.title` as TKey); },
});

/** Table columns in display order; the grid template lives in players.css (--pl-cols). */
export const COLUMNS: readonly ColumnDef[] = [
  column('rarity', 'info', 'left'),
  column('name', 'info', 'left'),
  column('rating', 'info', 'center'),
  column('pos', 'info', 'center'),
  column('nation', 'info', 'left'),
  column('league', 'info', 'left'),
  column('club', 'info', 'left'),
  column('PAC', 'fc', 'center'),
  column('SHO', 'fc', 'center'),
  column('PAS', 'fc', 'center'),
  column('DRI', 'fc', 'center'),
  column('DEF', 'fc', 'center'),
  column('PHY', 'fc', 'center'),
  column('att', 'mf', 'center'),
  column('ctl', 'mf', 'center'),
  column('def', 'mf', 'center'),
  column('origin', 'origin', 'center'),
];

/** Columns whose first cell starts a visually separated group. */
export const GROUP_STARTS: ReadonlySet<string> = new Set(['att', 'origin']);
