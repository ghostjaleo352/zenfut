import { describe, expect, it } from 'vitest';
import type { DraftCup } from '../data/types';
import { draftCupsFromServer } from './convert';
import type { FsDocument } from './firestore';

const s = (v: string) => ({ stringValue: v });
const n = (v: number) => ({ integerValue: String(v) });
const doc = (id: string, fields: Record<string, unknown>): FsDocument => ({ name: `projects/p/databases/(default)/documents/draftCups/${id}`, fields } as FsDocument);
const cup = (id: string, name: string, extra: Record<string, unknown> = {}) => doc(id, {
  name: s(name), isDaily: { booleanValue: false }, badgeUrl: s('https://cdn.example/27/draftCups/someBadge.png'),
  boostCondition: { mapValue: { fields: { type: s('nation'), minmax: s('min'), attribute: s('27'), value: n(3) } } },
  rewards: { arrayValue: { values: [
    { mapValue: { fields: { type: s('rewardQuery'), amount: n(1), rewardQuery: { mapValue: { fields: { ids: { arrayValue: { values: [s('id049')] } }, color: s('world_potm_nominee'), minRating: n(47), maxRating: n(99) } } } } } },
    { mapValue: { fields: { type: s('coins'), amount: n(40000) } } },
  ] } },
  ...extra,
});
const builtIn: DraftCup[] = [{ id: 'apk_1', name: 'Saudi League Cup', badge: 'draft_cup_badge_saudi_league', boost: null, rewards: [] }];

describe('draft cups from the server', () => {
  it('keeps the weekly cups newest first, then the built-in ones, without the daily cups', () => {
    const cups = draftCupsFromServer([cup('27_4', 'Old'), cup('27_8', 'New'), cup('27_9', 'Daily', { isDaily: { booleanValue: true } })], builtIn);
    expect(cups.map((c) => c.name)).toEqual(['New', 'Old', 'Saudi League Cup']);
    expect(cups[0]).toEqual({
      id: '27_8', name: 'New', badge: 'someBadge', boost: { type: 'nation', op: 'min', attr: '27', value: 3 },
      rewards: [{ type: 'card', color: 'world_potm_nominee', min: 47, max: 99, ids: ['id049'], amount: 1 }, { type: 'coins', amount: 40000 }],
    });
  });

  it('drops a badge name that is not a safe file name', () => {
    const cups = draftCupsFromServer([cup('27_5', 'X', { badgeUrl: s('https://cdn.example/a/..%2Fevil.png') })], []);
    expect(cups[0].badge).toBe('');
  });
});
