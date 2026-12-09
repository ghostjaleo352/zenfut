import type { Player } from '../../data/types';
import { t } from '../../lib/i18n';

export interface TypeGroup {
  /** Stable key: the card type, or `totw-<team>` for one TOTW team. */
  key: string;
  /** Card type (rarity colour key). */
  color: string;
  /** Block title ("TOTW · Equipo 11" or the card type's name). */
  title: string;
  /** Best rating first (user's decision 08-12-2026), then newest release. */
  players: Player[];
}

/** Cards of one release day (home "Nuevos"): the day as dd/mm/yy, best rating first. */
export interface DayGroup { key: string; title: string; players: Player[] }

/** Base Icon and Hero cards are not seasonal releases; their promo variants (thunderstruck_icon, halloween_hero...) stay. */
export const EXCLUDED_TYPES: readonly string[] = ['icon', 'hero'];

const TOTW_COLOR = 'totw_gold';

const timeOf = (when: (p: Player) => Date | null, p: Player): number => when(p)?.getTime() ?? 0;
const byRatingThenNewest = (when: (p: Player) => Date | null) => (a: Player, b: Player): number =>
  b.rating - a.rating || timeOf(when, b) - timeOf(when, a) || a.id.localeCompare(b.id);

const two = (n: number): string => String(n).padStart(2, '0');
/** A local day as dd/mm/yy (block title and key of the "Nuevos" view). */
export const dayTitle = (d: Date): string => `${two(d.getDate())}/${two(d.getMonth() + 1)}/${two(d.getFullYear() % 100)}`;

/** Cards grouped by the local day they came out, newest day first; cards inside by rating. Cards with no date are left out. */
export function groupByDay(players: readonly Player[], when: (p: Player) => Date | null): DayGroup[] {
  const days = new Map<string, { at: number; players: Player[] }>();
  for (const p of players) {
    const d = when(p);
    if (!d) continue;
    const key = dayTitle(d);
    const day = days.get(key) ?? { at: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), players: [] };
    days.set(key, { ...day, players: [...day.players, p] });
  }
  return [...days.entries()]
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([key, day]) => ({ key, title: key, players: [...day.players].sort(byRatingThenNewest(when)) }));
}

/**
 * Groups cards into blocks, newest first. TOTW is split in one block per team ("TOTW · Equipo 11", "... 10"...);
 * every other type is a single block. Blocks go by their latest release (ties by title), cards inside by rating (best
 * first) then release (newest first). Base Icon/Hero cards are left out.
 */
export function groupByType(
  players: readonly Player[],
  when: (p: Player) => Date | null,
  nameOf: (color: string) => string,
  /** Title of one TOTW team block ("TOTW · Equipo 11"), in the interface language. */
  teamTitle: (team: number) => string = (team) => t('home.totwTeam', { team }),
): TypeGroup[] {
  const blocks = new Map<string, TypeGroup>();
  for (const p of players) {
    if (EXCLUDED_TYPES.includes(p.color)) continue;
    const isTeam = p.color === TOTW_COLOR && p.totw > 0;
    const key = isTeam ? `totw-${p.totw}` : p.color;
    const title = isTeam ? teamTitle(p.totw) : nameOf(p.color);
    const block = blocks.get(key) ?? { key, color: p.color, title, players: [] };
    blocks.set(key, { ...block, players: [...block.players, p] });
  }
  const latest = (g: TypeGroup) => Math.max(...g.players.map((p) => timeOf(when, p)));
  return [...blocks.values()]
    .map((g) => ({
      ...g,
      players: [...g.players].sort(byRatingThenNewest(when)),
    }))
    .sort((a, b) => latest(b) - latest(a) || a.title.localeCompare(b.title, 'es', { numeric: true }));
}
