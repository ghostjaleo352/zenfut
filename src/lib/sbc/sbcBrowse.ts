import type { Sbc, SbcReward } from '../../data/types';
import type { SbcSection } from './sbcList';
import type { Apartado } from './sbcSections';
import { groupSeenKey, sbcSeenKey } from './sbcSeen';

/** Pure helpers of the SBC browser (apartados → groups → SBCs): what is new, the order, the reward preview. */

/** An SBC or group counts as new for this many days after it first showed up (red "NEW" corner). */
export const NEW_SBC_DAYS = 2;
const DAY_MS = 86_400_000;

/** One tile of an apartado: a group (opens its SBCs) or a loose SBC (opens it). */
export interface BrowseItem { key: string; id: number; seenKey: string; section: SbcSection; sbc: Sbc | null }

/** When the key first showed up (ms), or null (installed with the app or older than the kept window). */
export function seenAt(firstSeen: Readonly<Record<string, string>>, key: string): number | null {
  const at = firstSeen[key] ? Date.parse(firstSeen[key]) : Number.NaN;
  return Number.isFinite(at) ? at : null;
}

export const isNewSeen = (firstSeen: Readonly<Record<string, string>>, key: string, now: number): boolean => {
  const at = seenAt(firstSeen, key);
  return at !== null && now - at < NEW_SBC_DAYS * DAY_MS;
};

/** The tiles of an apartado: its groups, and the SBCs of the loose section one by one. */
export function apartadoItems(a: Apartado): BrowseItem[] {
  return a.sections.flatMap((s): BrowseItem[] => (s.group
    ? [{ key: s.key, id: s.group.id, seenKey: groupSeenKey(s.group.id), section: s, sbc: null }]
    : s.sbcs.map((sbc) => ({ key: `s${sbc.id}`, id: sbc.id, seenKey: sbcSeenKey(sbc.id), section: s, sbc }))));
}

/** Newest first: by the date it first showed up, then by id (the game numbers new groups and SBCs upwards). */
export function newestFirst<T extends { id: number; seenKey: string }>(items: readonly T[], firstSeen: Readonly<Record<string, string>>): T[] {
  const at = (x: T) => seenAt(firstSeen, x.seenKey) ?? Number.NEGATIVE_INFINITY;
  return [...items].sort((a, b) => at(b) - at(a) || b.id - a.id);
}

/** The SBCs of a group as tiles, newest first. */
export function sbcItems(section: SbcSection, firstSeen: Readonly<Record<string, string>>): BrowseItem[] {
  const items = section.sbcs.map((sbc) => ({ key: `s${sbc.id}`, id: sbc.id, seenKey: sbcSeenKey(sbc.id), section, sbc }));
  return newestFirst(items, firstSeen);
}

/** The reward that best shows a tile: a card reward first (a player), else the first one. */
export function leadReward(item: BrowseItem): SbcReward | null {
  const rewards = item.sbc ? item.sbc.rewards : [...(item.section.group?.rewards ?? []), ...item.section.sbcs.flatMap((s) => s.rewards)];
  return rewards.find((r) => r.type === 'card') ?? rewards[0] ?? null;
}

/**
 * The apartado's picture: the rewards of the 3 newest things that came out in it (user's decision 08-12-2026), one per
 * tile (its card reward, else its first one). An apartado with fewer tiles fills up with the rewards of its newest SBCs.
 * At most `n`, newest first, no reward twice.
 */
export function previewRewards(items: readonly BrowseItem[], n = 3, firstSeen: Readonly<Record<string, string>> = {}): SbcReward[] {
  const leads = items.map(leadReward).filter((r): r is SbcReward => r !== null);
  const newestSbcs = items.flatMap((it) => (it.sbc ? [] : sbcItems(it.section, firstSeen)));
  const more = newestSbcs.map(leadReward).filter((r): r is SbcReward => r !== null);
  return [...new Set([...leads, ...more])].slice(0, n);
}
