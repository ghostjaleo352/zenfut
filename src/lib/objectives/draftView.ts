import type { DraftEra, DraftExtra, DraftLeague, Player } from '../../data/types';
import { formatNumber, t, tn } from '../../lib/i18n';

/** What the "Draft" page shows of one league of the game's Draft Leagues mode. */
export interface DraftRewardView {
  wins: number;
  era: DraftEra;
  eraLabel: string;
  winsLabel: string;
  /** null when the card is not in the loaded data (it is still listed, as unavailable). */
  player: Player | null;
}
export interface DraftLeagueView { league: DraftLeague; rewards: DraftRewardView[] }

/** The tag the game prints on the side of each reward card, in the interface language. */
export const eraLabel = (era: DraftEra): string => t(`draft.era.${era}`);

export const winsText = (wins: number): string => tn('draft.wins', wins);

function coinsText(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) return t('draft.coinsK', { k: amount / 1000 });
  return t('draft.coins', { amount: formatNumber(amount) });
}

/** One of the other rewards of a league (player pick, packs, coins, items) in the interface language. */
export function extraText(extra: DraftExtra): string {
  switch (extra.kind) {
    case 'pick': return t('draft.pick', { rating: extra.rating, count: extra.count });
    case 'pack': return t('draft.pack', { label: extra.label, count: extra.count });
    case 'coins': return coinsText(extra.amount);
    case 'item': return `${extra.label} ×${extra.count}`;
  }
}

/** The league with its 3 cards in the order they are won (1, 2, 3 league titles). */
export function draftLeagueView(league: DraftLeague, byId: ReadonlyMap<string, Player>): DraftLeagueView {
  const rewards = [...league.rewards].sort((a, b) => a.wins - b.wins).map((r) => ({
    wins: r.wins, era: r.era, eraLabel: eraLabel(r.era), winsLabel: winsText(r.wins), player: byId.get(r.playerId) ?? null,
  }));
  return { league, rewards };
}
