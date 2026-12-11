import type { DraftCup, Player, SbcCondition, SbcReward } from '../../data/types';

/** Reads data/draft_cups.json defensively: anything malformed is left out (never throws). */
export function asDraftCups(raw: unknown): DraftCup[] {
  const cups = (raw as { cups?: unknown } | null)?.cups;
  if (!Array.isArray(cups)) return [];
  return cups.flatMap((c): DraftCup[] => {
    if (!c || typeof c !== 'object') return [];
    const o = c as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.name !== 'string' || !o.name) return [];
    const rewards = Array.isArray(o.rewards) ? o.rewards.filter(isReward) : [];
    return [{ id: o.id, name: o.name, badge: typeof o.badge === 'string' ? o.badge : '', boost: asCondition(o.boost), rewards }];
  });
}

const isReward = (r: unknown): r is SbcReward =>
  !!r && typeof r === 'object' && typeof (r as SbcReward).type === 'string' && typeof (r as SbcReward).amount === 'number';

function asCondition(raw: unknown): SbcCondition | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.type !== 'string' || !c.type) return null;
  return {
    type: c.type, op: typeof c.op === 'string' ? c.op : 'min', attr: typeof c.attr === 'string' ? c.attr : '',
    value: typeof c.value === 'number' ? c.value : 0,
  };
}

/**
 * A card reward with several ids gives ONE of them at random: the game shows only the colour's card design (WPOTM
 * Defender Cup: one of Verbruggen, Grimaldo, Konsa), never a player (user, 11-12-2026). The game (A5/c.p in 27.1) picks only
 * among those ids, first among the ones the user does not own yet. One id = that very card (Esposito).
 */
export const isCardPool = (r: SbcReward): boolean => r.type === 'card' && (r.ids?.length ?? 0) > 1;

/** The reward as the game shows it: a random pool becomes "a card of this colour" (no player). */
export const shownReward = (r: SbcReward): SbcReward => (isCardPool(r) ? { ...r, ids: [] } : r);

/** The cards a pool can give ("Verbruggen 89"), in the data's order; the ones missing from the data are left out. */
export const poolCards = (r: SbcReward, byId: ReadonlyMap<string, Player>): Player[] =>
  (isCardPool(r) ? (r.ids ?? []).flatMap((id) => byId.get(id) ?? []) : []);

/** The card a cup gives for sure (a card reward with one card), when it is in the data. */
export function cupCard(cup: DraftCup, byId: ReadonlyMap<string, Player>): Player | null {
  for (const r of cup.rewards) {
    if (r.type !== 'card' || r.ids?.length !== 1) continue;
    const card = byId.get(r.ids[0]);
    if (card) return card;
  }
  return null;
}

/** The reward that shows a cup best, as the game shows it: its card reward first, else the first one. */
export function cupLeadReward(cup: DraftCup): SbcReward | null {
  const lead = cup.rewards.find((r) => r.type === 'card') ?? cup.rewards[0] ?? null;
  return lead ? shownReward(lead) : null;
}
