import type { Sbc, SbcData, SbcGroup } from '../../data/types';

/** One block of the SBC list: a game SBC group, or the loose (standalone) SBCs. */
export interface SbcSection { key: string; title: string; desc: string; badge: string; group: SbcGroup | null; sbcs: Sbc[] }

export const STANDALONE_TITLE = 'Básicos y mejoras';
const STANDALONE_DESC = 'SBCs sueltos: primeros pasos, mejoras e intercambios repetibles.';

export function buildSections(data: SbcData): SbcSection[] {
  const groups: SbcSection[] = data.groups.map((g) => ({ key: `g${g.id}`, title: g.name, desc: g.desc, badge: g.badge, group: g, sbcs: g.sbcs }));
  if (!data.standalone.length) return groups;
  return [...groups, { key: 'standalone', title: STANDALONE_TITLE, desc: STANDALONE_DESC, badge: data.standalone[0].badge, group: null, sbcs: data.standalone }];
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
