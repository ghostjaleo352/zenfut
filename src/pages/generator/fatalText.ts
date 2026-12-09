import type { Lookups } from '../../data/types';
import { isTeamBonus, type Bonus, type FatalMode } from '../../engine/fatal';
import { formatSigned } from '../../lib/generator/generatorForm';
import { teamBonusText } from '../../lib/generator/generatorView';
import { t } from '../../lib/i18n';

/** A rating cap of 99 means the plantilla has no team-average limit. */
export const NO_CAP = 99;

export const capLabel = (cap: number): string => (cap >= NO_CAP ? t('fatal.capNone') : t('fatal.capMax', { cap }));
export const capShort = (cap: number): string => (cap >= NO_CAP ? t('fatal.capFree') : `${cap}`);

/** Name, short tag (the game's) and one-line rules (interface language, read each time it is shown) of each Fatal mode. */
export const FATAL_MODE_INFO: Record<FatalMode, { label: string; tag: string; readonly help: string }> = {
  sim: { label: 'Fatal Sim', tag: 'SIM', get help() { return t('fatal.modeHelp.sim'); } },
  myclub: { label: 'Fatal My Club', tag: 'MC', get help() { return t('fatal.modeHelp.myclub'); } },
};

const ELEMENT_TABLE = {
  nation: (l: Lookups) => l.nations,
  league: (l: Lookups) => l.leagues,
  club: (l: Lookups) => l.clubs,
} as const;

/** Human name of what a bonus applies to: a nation / league / club / card-type, or the team-wide condition text. */
export function bonusTarget(b: Bonus, lookups: Lookups): string {
  if (isTeamBonus(b)) return teamBonusText(b);
  if (b.kind === 'color') return lookups.rarities[String(b.id)]?.name ?? String(b.id);
  return ELEMENT_TABLE[b.kind](lookups)[String(b.id)]?.name ?? `#${b.id}`;
}

/** "+2 ATA · +1 DEF" of a bonus (only the stats that change). */
export function bonusStats(b: Bonus): string {
  const parts = [
    b.att && `${formatSigned(b.att)} ${t('stats.att')}`,
    b.ctl && `${formatSigned(b.ctl)} ${t('stats.ctl')}`,
    b.def && `${formatSigned(b.def)} ${t('stats.def')}`,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : t('fatal.noChange');
}

/** Notice above the tiles while the squads are being generated (here, or by the PC when you look from the phone). */
export const generatingNotice = (done: number, total: number, personal: boolean): string =>
  t(personal ? 'fatal.generatingMine' : 'fatal.generating', { done, total });
