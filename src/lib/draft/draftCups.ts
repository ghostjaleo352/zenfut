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

/** The card a cup gives (its first card reward, when the card is in the data). */
export function cupCard(cup: DraftCup, byId: ReadonlyMap<string, Player>): Player | null {
  for (const r of cup.rewards) {
    if (r.type !== 'card') continue;
    const card = (r.ids ?? []).map((id) => byId.get(id)).find((p) => p !== undefined);
    if (card) return card;
  }
  return null;
}

/** The reward that shows a cup best: its card reward first, else the first one. */
export const cupLeadReward = (cup: DraftCup): SbcReward | null => cup.rewards.find((r) => r.type === 'card') ?? cup.rewards[0] ?? null;
