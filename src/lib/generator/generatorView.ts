import type { LookupEntry, Lookups, Player } from '../../data/types';
import { computeChemistry, type ChemResult } from '../../engine/chemistry';
import { toFatalCards, type Bonus, type FatalCard, type TeamBonus } from '../../engine/fatal';
import { clubUrl, leagueUrl, nationUrl } from '../cards/assets';
import { formatNumber, t, tn } from '../../lib/i18n';

/** Everything the results view needs about one squad laid out on its formation. */
export interface SquadView {
  chem: ChemResult;
  /** Effective duel values per slot (base stat + bonuses + chemistry bonus). */
  cards: FatalCard[];
}

export function describeSquad(slots: readonly string[], squad: readonly Player[], bonuses: readonly Bonus[]): SquadView {
  return { chem: computeChemistry(slots, squad), cards: toFatalCards(slots, squad, bonuses) };
}

/** 0.713 -> "71,3 %" (es) / "71.3%" (en) */
export const formatPct = (fraction: number): string =>
  formatNumber(fraction, { style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: 1 });

export type TeamCountKind = 'nation' | 'league' | 'club';

export interface TeamCountEntry { id: number; name: string; count: number; imgSrc: string }

const TABLES: Readonly<Record<TeamCountKind, { table: (l: Lookups) => Record<string, LookupEntry>; img: (id: number) => string }>> = {
  nation: { table: (l) => l.nations, img: nationUrl },
  league: { table: (l) => l.leagues, img: leagueUrl },
  club: { table: (l) => l.clubs, img: clubUrl },
};

/** Nations / leagues / clubs that count at least `minCount` times in the squad, biggest first. */
export function teamCountEntries(
  counts: ReadonlyMap<number, number>, kind: TeamCountKind, lookups: Lookups, minCount = 2,
): TeamCountEntry[] {
  const { table, img } = TABLES[kind];
  const names = table(lookups);
  return [...counts.entries()]
    .filter(([, count]) => count >= minCount)
    .map(([id, count]) => ({ id, count, name: names[String(id)]?.name ?? `#${id}`, imgSrc: img(id) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
}


/** "6+ tipos de carta" / "Máx. 1 tipo de carta": how the game writes series conditions (interface language). */
export function teamBonusText(b: Pick<TeamBonus, 'kind' | 'op' | 'value'>): string {
  const noun = tn(`generator.bonus.nouns.${b.kind}`, b.value);
  return t(b.op === 'min' ? 'generator.bonus.teamMin' : 'generator.bonus.teamMax', { value: b.value, noun });
}
