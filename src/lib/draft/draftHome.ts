import type { DraftCup, Player, SbcReward } from '../../data/types';
import type { DraftLeagueView } from '../objectives/draftView';
import { cupLeadReward } from './draftCups';

/** How many cards the Draft home shows per apartado (like the SBC home). */
export const PREVIEW_CARDS = 3;

const bestCard = (view: DraftLeagueView): Player | null =>
  view.rewards.reduce<Player | null>((best, r) => (r.player && (!best || r.player.rating > best.rating) ? r.player : best), null);

/**
 * The 3 cards of the "Ligas" box (user's decision 11-12-2026): the best card of each league. With more than 3 leagues
 * (they come newest first), each newer league's card takes the place of the lowest-rated card kept so far, so the
 * highest-rated one (Serie A's Scirea today) is the last to go. Highest rating first (it goes in the middle).
 */
export function leaguePreview(views: readonly DraftLeagueView[]): Player[] {
  const kept: Player[] = [];
  for (const view of [...views].reverse()) {
    const card = bestCard(view);
    if (!card) continue;
    if (kept.length < PREVIEW_CARDS) {
      kept.push(card);
      continue;
    }
    const lowest = kept.reduce((low, p, i) => (p.rating < kept[low].rating ? i : low), 0);
    kept[lowest] = card;
  }
  return [...kept].sort((a, b) => b.rating - a.rating);
}

/** The rewards of the "Copas" box: the lead reward (its card) of the 3 newest cups. */
export const cupPreview = (cups: readonly DraftCup[]): SbcReward[] =>
  cups.slice(0, PREVIEW_CARDS).flatMap((c) => cupLeadReward(c) ?? []);
