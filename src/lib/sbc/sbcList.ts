import type { Sbc, SbcData, SbcGroup } from '../../data/types';
import { t } from '../../lib/i18n';

/** One block of the SBC list: a game SBC group, or the loose (standalone) SBCs. */
export interface SbcSection { key: string; title: string; desc: string; badge: string; group: SbcGroup | null; sbcs: Sbc[] }

/** Title and description of the block of loose SBCs (they have no game group to name them). */
export interface StandaloneLabels { title: string; desc: string }

export const standaloneLabels = (): StandaloneLabels => ({ title: t('sbc.standaloneTitle'), desc: t('sbc.standaloneDesc') });

export function buildSections(data: SbcData, standalone: StandaloneLabels = standaloneLabels()): SbcSection[] {
  const groups: SbcSection[] = data.groups.map((g) => ({ key: `g${g.id}`, title: g.name, desc: g.desc, badge: g.badge, group: g, sbcs: g.sbcs }));
  if (!data.standalone.length) return groups;
  return [...groups, { key: 'standalone', title: standalone.title, desc: standalone.desc, badge: data.standalone[0].badge, group: null, sbcs: data.standalone }];
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
/** The query as the search compares it: trimmed, lower case, without accents (a lone accent is no search). */
const searchKey = (query: string) => fold(query).trim();

/** Keep whole sections whose title matches, otherwise only the SBCs whose name matches. */
export function filterSections(sections: readonly SbcSection[], query: string): SbcSection[] {
  const q = searchKey(query);
  if (!q) return [...sections];
  return sections
    .map((s) => (fold(s.title).includes(q) ? s : { ...s, sbcs: s.sbcs.filter((x) => fold(x.name).includes(q)) }))
    .filter((s) => s.sbcs.length > 0);
}

export function locateSbc(sections: readonly SbcSection[], id: number): { section: SbcSection; sbc: Sbc } | null {
  for (const section of sections) {
    const sbc = section.sbcs.find((s) => s.id === id);
    if (sbc) return { section, sbc };
  }
  return null;
}

/**
 * Which groups of the SBC list are unfolded. While browsing: the ones opened by hand (none at first). While searching:
 * every group with results, except the ones folded by hand during that same search (`searchedFor`).
 */
export interface FoldState { readonly open: ReadonlySet<string>; readonly foldedInSearch: ReadonlySet<string>; readonly searchedFor: string }
export type FoldAction =
  | { type: 'toggle'; key: string; query: string }
  | { type: 'reveal'; key: string }; // an SBC of this group was picked

export const INITIAL_FOLD: FoldState = { open: new Set(), foldedInSearch: new Set(), searchedFor: '' };

const flip = (set: ReadonlySet<string>, key: string): Set<string> => {
  const next = new Set(set);
  if (!next.delete(key)) next.add(key);
  return next;
};

export function isUnfolded(state: FoldState, key: string, query: string): boolean {
  const q = searchKey(query);
  if (!q) return state.open.has(key);
  return state.searchedFor !== q || !state.foldedInSearch.has(key);
}

export function foldReducer(state: FoldState, action: FoldAction): FoldState {
  if (action.type === 'reveal') {
    if (state.open.has(action.key) && !state.foldedInSearch.has(action.key)) return state;
    const foldedInSearch = new Set(state.foldedInSearch);
    foldedInSearch.delete(action.key);
    return { ...state, open: new Set(state.open).add(action.key), foldedInSearch };
  }
  const q = searchKey(action.query);
  if (!q) return { ...state, open: flip(state.open, action.key) };
  const current = state.searchedFor === q ? state.foldedInSearch : new Set<string>();
  return { ...state, searchedFor: q, foldedInSearch: flip(current, action.key) };
}
