import { FLAG_WOMAN, type Player } from '../data/types';

/**
 * Higher/Lower (game mode): a card is shown with one of its stats marked, and the game gives 1 to 3 clues about the next
 * card (card type, nation, main position, club, or the player himself). The player guesses whether the next card's same stat is higher or
 * lower. The deck is every men's card of the game; the odds here assume each card matching the clues is equally likely.
 */

/** The stats the mode asks about: the overall and the 6 face stats (the game's own attack / control / defence never). */
export const HL_STATS = ['rating', 'PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'] as const;
export type HlStat = typeof HL_STATS[number];

/** The clues shown about the next card; null = not shown. */
export interface HlClues {
  /** Card type (the card's colour / rarity id, e.g. rare_gold, totw_gold). */
  color: string | null;
  nationId: number | null;
  /** Main position only (the card's alternative positions do not count). */
  pos: string | null;
  clubId: number | null;
  /** The real player (every version of him: all the cards that share the card's baseId). */
  baseId: number | null;
}

export const NO_CLUES: HlClues = { color: null, nationId: null, pos: null, clubId: null, baseId: null };

export interface HlOdds { total: number; higher: number; lower: number; equal: number }
export type HlSide = 'higher' | 'lower';

/** The cards the mode can deal: every card except the women's ones. */
export function hlPool(players: readonly Player[]): Player[] {
  return players.filter((p) => (p.flags & FLAG_WOMAN) === 0);
}

const matches = (p: Player, c: HlClues): boolean =>
  (c.color === null || p.color === c.color)
  && (c.nationId === null || p.nationId === c.nationId)
  && (c.pos === null || p.pos === c.pos)
  && (c.clubId === null || p.clubId === c.clubId)
  && (c.baseId === null || p.baseId === c.baseId);

/**
 * The cards that can come next under the clues: never the card on the table itself and, once the stat is known, never a
 * card with the same value in it (the game never deals a tie). No card-type clue = every type, special ones included.
 */
export function hlCandidates(pool: readonly Player[], clues: HlClues, known: Player | null, stat: HlStat | null = null): Player[] {
  const tieValue = known && stat ? known[stat] : null;
  return pool.filter((p) => p.id !== known?.id && matches(p, clues) && (tieValue === null || p[stat as HlStat] !== tieValue));
}

/** How many of the possible next cards have the stat above, below or equal to the known card's. */
export function hlOdds(known: Player, stat: HlStat, next: readonly Player[]): HlOdds {
  const value = known[stat];
  let higher = 0;
  let lower = 0;
  for (const p of next) {
    if (p[stat] > value) higher += 1;
    else if (p[stat] < value) lower += 1;
  }
  return { total: next.length, higher, lower, equal: next.length - higher - lower };
}

/** The likelier side; null when no card is possible or both sides are equally likely. */
export function hlRecommendation(odds: HlOdds): HlSide | null {
  if (odds.total === 0 || odds.higher === odds.lower) return null;
  return odds.higher > odds.lower ? 'higher' : 'lower';
}
