import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { asSpecialBadges, withGameName } from './specialBadges';

const raw = JSON.parse(readFileSync(resolve(__dirname, '../../../data/special_badges.json'), 'utf-8'));

describe('special badges', () => {
  const badges = asSpecialBadges(raw);

  it('reads the season badges in the game order, 3 levels each', () => {
    expect(badges).toHaveLength(47);
    expect(badges.slice(0, 4).map((b) => b.id)).toEqual(['specialBadgeDefault', 'specialBadgeDraft121', 'specialBadgeCollection100', 'specialBadgeSquadBuilder125']);
    expect(badges.every((b) => b.levels.length === 3 && b.image !== '')).toBe(true);
    expect(badges.filter((b) => b.mode).map((b) => b.mode)).toEqual(expect.arrayContaining(['higherLower', 'packDuos']));
  });

  it('keeps the brand out of the data and puts the game name back', () => {
    expect(badges[0].title).toBe('{game} 27');
    expect(withGameName(badges[0].title, 'GAME')).toBe('GAME 27');
  });

  it('never throws on bad data', () => {
    expect(asSpecialBadges(undefined)).toEqual([]);
    expect(asSpecialBadges({ badges: [{ id: 'a', title: 'A', levels: [] }, 3] })).toEqual([]);
  });
});
