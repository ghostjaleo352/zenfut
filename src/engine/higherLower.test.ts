import { describe, expect, it } from 'vitest';
import { FLAG_WOMAN, type Player } from '../data/types';
import { HL_STATS, hlCandidates, hlOdds, hlPool, hlRecommendation, type HlClues } from './higherLower';

const card = (id: string, over: Partial<Player> = {}): Player => ({
  id, name: id, rating: 80, pos: 'ST', alt: [], color: 'rare_gold', nationId: 1, leagueId: 1, clubId: 1,
  PAC: 70, SHO: 70, PAS: 70, DRI: 70, DEF: 70, PHY: 70, att: 70, ctl: 70, def: 70,
  baseId: 1, itemId: 1, totw: -1, packable: 0, tradable: true, inTokens: true, inPicks: true,
  specialChem: '', date: 0, face: '', cardBg: 'rare_gold', flags: 0, ...over,
} as Player);

const NONE: HlClues = { color: null, nationId: null, pos: null, clubId: null, baseId: null };

describe('Higher/Lower pool', () => {
  it('leaves the women cards out (the mode only deals men)', () => {
    const pool = hlPool([card('a'), card('w', { flags: FLAG_WOMAN }), card('b')]);
    expect(pool.map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('asks only about the overall and the 6 face stats (never attack / control / defence)', () => {
    expect(HL_STATS).toEqual(['rating', 'PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY']);
  });
});

describe('Higher/Lower candidates', () => {
  const pool = [
    card('pt-lw-gala', { nationId: 38, pos: 'LW', clubId: 325, color: 'rare_gold' }),
    card('pt-lw-other', { nationId: 38, pos: 'LW', clubId: 9, color: 'totw_gold' }),
    card('es-st-gala', { nationId: 45, pos: 'ST', clubId: 325, color: 'rare_gold' }),
  ];

  it('every clue narrows the cards that can come next (main position only, not the alternatives)', () => {
    expect(hlCandidates(pool, NONE, null)).toHaveLength(3);
    expect(hlCandidates(pool, { ...NONE, nationId: 38 }, null).map((p) => p.id)).toEqual(['pt-lw-gala', 'pt-lw-other']);
    expect(hlCandidates(pool, { ...NONE, nationId: 38, clubId: 325 }, null).map((p) => p.id)).toEqual(['pt-lw-gala']);
    expect(hlCandidates(pool, { ...NONE, color: 'rare_gold', pos: 'ST' }, null).map((p) => p.id)).toEqual(['es-st-gala']);
    expect(hlCandidates([card('x', { pos: 'CM', alt: ['LW'] })], { ...NONE, pos: 'LW' }, null)).toEqual([]);
  });

  it('the player clue keeps every card of that real player (all versions share the baseId), never a namesake', () => {
    const cards = [card('kylian-91', { baseId: 231747 }), card('kylian-97', { baseId: 231747 }), card('ethan', { baseId: 278172 })];
    expect(hlCandidates(cards, { ...NONE, baseId: 231747 }, null).map((p) => p.id)).toEqual(['kylian-91', 'kylian-97']);
  });

  it('the card on the table cannot come next', () => {
    expect(hlCandidates(pool, NONE, pool[2]).map((p) => p.id)).toEqual(['pt-lw-gala', 'pt-lw-other']);
  });

  it('a card with the same value in the marked stat cannot come next (the game never deals a tie)', () => {
    const known = card('k', { PHY: 80 });
    const five = [card('a', { PHY: 80 }), card('b', { PHY: 81 }), card('c', { PHY: 60 }), card('d', { PHY: 80 }), card('e', { PHY: 99 })];
    expect(hlCandidates(five, NONE, known, 'PHY').map((p) => p.id)).toEqual(['b', 'c', 'e']);
    expect(hlCandidates(five, NONE, known, null)).toHaveLength(5); // no stat yet: nothing to rule out
  });

  it('without a card-type clue every type can come next, special cards included', () => {
    const mixed = [card('gold'), card('totw', { color: 'totw_gold' }), card('icon', { color: 'icon' })];
    expect(hlCandidates(mixed, NONE, null).map((p) => p.color)).toEqual(['rare_gold', 'totw_gold', 'icon']);
  });
});

describe('Higher/Lower odds', () => {
  const known = card('k', { PAC: 80 });
  const next = [card('a', { PAC: 90 }), card('b', { PAC: 85 }), card('c', { PAC: 70 }), card('d', { PAC: 80 })];

  it('counts the cards above and below the known value', () => {
    expect(hlOdds(known, 'PAC', hlCandidates(next, NONE, known, 'PAC'))).toEqual({ total: 3, higher: 2, lower: 1, equal: 0 });
  });

  it('works for the overall too', () => {
    expect(hlOdds(card('k', { rating: 75 }), 'rating', [card('a', { rating: 76 }), card('b', { rating: 60 })]))
      .toEqual({ total: 2, higher: 1, lower: 1, equal: 0 });
  });

  it('recommends the likelier side, none when there is nothing to compare or it is a coin toss', () => {
    expect(hlRecommendation(hlOdds(known, 'PAC', next))).toBe('higher');
    expect(hlRecommendation({ total: 3, higher: 0, lower: 3, equal: 0 })).toBe('lower');
    expect(hlRecommendation({ total: 2, higher: 1, lower: 1, equal: 0 })).toBeNull();
    expect(hlRecommendation({ total: 0, higher: 0, lower: 0, equal: 0 })).toBeNull();
  });
});
