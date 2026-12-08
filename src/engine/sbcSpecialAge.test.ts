import { describe, expect, it } from 'vitest';
import type { Player } from '../data/types';
import { specialAge } from './sbcSolver';

const card = (color: string, date: number) => ({ id: `${color}${date}`, color, date, rating: 85 }) as unknown as Player;

describe('SBC tie-break: older special cards first', () => {
  it('an older special card ranks before a newer one; plain and base Icon / Hero cards do not count', () => {
    expect(specialAge(card('totw_gold', 3))).toBeLessThan(specialAge(card('thunderstruck', 88)));
    expect(specialAge(card('rare_gold', 90))).toBe(0);
    expect(specialAge(card('icon', 90))).toBe(0);
    expect(specialAge(card('hero', 90))).toBe(0);
  });
});
