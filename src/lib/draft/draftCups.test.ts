import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Player } from '../../data/types';
import { asDraftCups, cupCard, cupLeadReward, isCardPool, poolCards, shownReward } from './draftCups';

const raw = JSON.parse(readFileSync(resolve(__dirname, '../../../data/draft_cups.json'), 'utf-8'));

describe('draft cups', () => {
  it('reads the shipped cups, newest first, without the daily ones', () => {
    const cups = asDraftCups(raw);
    expect(cups.length).toBeGreaterThanOrEqual(8);
    expect(cups.map((c) => c.name)).toEqual(expect.arrayContaining(['Saudi League Cup', 'Spanish Trophy', 'Debut Icon Cup', 'WPOTM Attacker Cup']));
    expect(cups.some((c) => /daily/i.test(c.name))).toBe(false);
    expect(cups.at(-1)?.name).toBe('Saudi League Cup');
    expect(cups.every((c) => c.badge !== '' && c.rewards.length > 0)).toBe(true);
  });

  it('leaves out anything malformed and never throws', () => {
    expect(asDraftCups(null)).toEqual([]);
    expect(asDraftCups({ cups: [null, { id: 1 }, { id: 'x', name: '' }, { id: 'y', name: 'Y', rewards: [{ type: 'coins' }], boost: 5 }] }))
      .toEqual([{ id: 'y', name: 'Y', badge: '', boost: null, rewards: [] }]);
  });

  it('shows a cup by its card reward', () => {
    const cup = { id: 'c', name: 'C', badge: '', boost: null, rewards: [{ type: 'coins', amount: 1 }, { type: 'card', amount: 1, ids: ['a'] }] };
    const a = { id: 'a' } as Player;
    expect(cupLeadReward(cup)?.type).toBe('card');
    expect(cupCard(cup, new Map([['a', a]]))).toBe(a);
    expect(cupCard(cup, new Map())).toBeNull();
  });
});

describe('a cup card that is one of several', () => {
  const pool = { type: 'card', amount: 1, color: 'world_potm_nominee', min: 47, max: 99, ids: ['a', 'b', 'c'] };
  const one = { type: 'card', amount: 1, ids: ['e'] };
  const byId = new Map(['a', 'b', 'e'].map((id) => [id, { id, name: id, rating: 88 } as Player]));

  it('is shown as a card of the colour, not as a player (the game picks one of them at random)', () => {
    expect(isCardPool(pool)).toBe(true);
    expect(shownReward(pool).ids).toEqual([]);
    expect(poolCards(pool, byId).map((p) => p.id)).toEqual(['a', 'b']);
    const cup = { id: 'x', name: 'X', badge: '', boost: null, rewards: [pool] };
    expect(cupLeadReward(cup)?.ids).toEqual([]);
    expect(cupCard(cup, byId)).toBeNull();
  });

  it('a single card stays that card', () => {
    expect(isCardPool(one)).toBe(false);
    expect(cupCard({ id: 'y', name: 'Y', badge: '', boost: null, rewards: [one] }, byId)?.id).toBe('e');
  });
});

