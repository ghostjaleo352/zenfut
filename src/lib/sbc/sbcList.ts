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
