import { describe, expect, it } from 'vitest';
import type { Player } from '../../data/types';
import { groupByDay, groupByType } from './newPlayersByType';

const card = (id: string, color: string, rating: number, day: number, totw = 0) => ({ id, color, rating, totw, date: day }) as Player;
/** `date` doubles as the day of the month in these tests. */
const when = (p: Player) => new Date(2026, 10, p.date);
const name = (color: string) => `N:${color}`;

describe('groupByDay (home "Nuevos")', () => {
  it('one block per release day titled dd/mm/yy, newest day first, cards by rating; no date = left out', () => {
    const days = groupByDay([card('a', 'gold', 80, 3), card('b', 'totw_gold', 90, 5), card('c', 'gold', 85, 3), card('d', 'gold', 99, 0)], (p) => (p.date ? when(p) : null));
    expect(days.map((d) => d.title)).toEqual(['05/11/26', '03/11/26']);
    expect(days[1].players.map((p) => p.id)).toEqual(['c', 'a']);
  });
});

describe('groupByType', () => {
  it('splits TOTW into one block per team, newest team first', () => {
    const groups = groupByType(
      [card('a', 'totw_gold', 84, 3, 1), card('b', 'totw_gold', 90, 17, 3), card('c', 'totw_gold', 86, 10, 2), card('d', 'totw_gold', 80, 17, 3)],
      when,
      name,
    );
    expect(groups.map((g) => g.title)).toEqual(['TOTW · Equipo 3', 'TOTW · Equipo 2', 'TOTW · Equipo 1']);
    expect(groups[0].players.map((p) => p.id)).toEqual(['b', 'd']);
  });

  it('leaves out base icon and hero but keeps their promo variants', () => {
    const groups = groupByType(
      [card('i', 'icon', 95, 20), card('h', 'hero', 90, 20), card('t', 'thunderstruck_icon', 92, 5), card('x', 'halloween_hero', 91, 6)],
      when,
      name,
    );
    expect(groups.map((g) => g.color)).toEqual(['halloween_hero', 'thunderstruck_icon']);
  });

  it('orders blocks by latest release (ties by title), cards by rating then newest', () => {
    const groups = groupByType(
      [card('a', 'gold', 80, 2), card('b', 'gold', 85, 9), card('c', 'gold', 90, 9), card('d', 'zeta', 70, 12), card('e', 'alfa', 70, 12), card('f', 'totw_gold', 88, 9, 4)],
      when,
      name,
    );
    expect(groups.map((g) => g.title)).toEqual(['N:alfa', 'N:zeta', 'N:gold', 'TOTW · Equipo 4']);
    expect(groups[2].players.map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  it('sorts the cards of a block by rating, not by release', () => {
    const [g] = groupByType([card('new', 'gold', 80, 20), card('old', 'gold', 91, 2)], when, name);
    expect(g.players.map((p) => p.id)).toEqual(['old', 'new']);
  });

  it('returns nothing for an empty list and does not mutate the input', () => {
    const input = [card('a', 'gold', 80, 1), card('b', 'gold', 82, 2)];
    expect(groupByType([], when, name)).toEqual([]);
    groupByType(input, when, name);
    expect(input.map((p) => p.id)).toEqual(['a', 'b']);
  });
});
