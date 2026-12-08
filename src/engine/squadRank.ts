import { fitnessScore, myClubScore, squadStrength, toFatalCards, type Bonus, type FatalMode } from './fatal';
import type { GeneratorResult } from './optimizer';

/** The score squads are ranked by (as in generate): Sim = wins, margin, strength; My Club = the exact My Club score. */
export function resultScore(mode: FatalMode, bonuses: readonly Bonus[], result: GeneratorResult): number {
  if (!result.option || !result.formation) return Number.NEGATIVE_INFINITY;
  const cards = toFatalCards(result.formation.slots, result.option.players, bonuses);
  return mode === 'myclub' ? myClubScore(cards) : fitnessScore(result.option.stats, squadStrength(mode, result.formation.slots, cards));
}

/** The win rate the app shows, in tenths of a percent: two squads with the same shown % compare equal. */
const shownWin = (r: GeneratorResult): number => Math.round((r.option?.stats?.win ?? -1) * 1000);

/**
 * The user's squad or the Best one: the Best squad wins unless the user's squad wins strictly more matches (same shown %
 * = the Best squad, user's decision 08-12-2026). `best` null = no fieldable Best squad: the user's squad.
 */
export function preferBest(own: GeneratorResult, best: GeneratorResult | null): GeneratorResult {
  if (!best?.option) return own;
  if (!own.option) return best;
  return shownWin(best) >= shownWin(own) ? best : own;
}

/** The search result, or the fallback (a squad known to be valid for the same plantilla) when it scores strictly higher. */
export const betterOf = (
  found: GeneratorResult, fallback: GeneratorResult | null | undefined, score: (r: GeneratorResult) => number,
): GeneratorResult => (fallback && score(fallback) > score(found) ? fallback : found);
