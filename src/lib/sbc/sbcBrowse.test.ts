import { describe, expect, it } from 'vitest';
import type { Sbc, SbcGroup } from '../../data/types';
import { apartadoItems, isNewSeen, leadReward, newestFirst, previewRewards, sbcItems } from './sbcBrowse';
import type { SbcSection } from './sbcList';
import type { Apartado } from './sbcSections';

const sbc = (id: number, rewards: Sbc['rewards'] = [{ type: 'gold', amount: 1 }]): Sbc =>
  ({ id, name: `S${id}`, desc: '', badge: 'b', formation: '4-3-3', category: null, difficulty: null, numAvailable: 1, conditions: [], rewards });
const group = (id: number, sbcs: Sbc[], rewards: SbcGroup['rewards'] = []): SbcSection => ({
  key: `g${id}`, title: `G${id}`, desc: '', badge: 'b', sbcs,
  group: { id, name: `G${id}`, desc: '', badge: 'b', category: null, sbcs, rewards },
});
const loose = (sbcs: Sbc[]): SbcSection => ({ key: 'standalone', title: 'Sueltos', desc: '', badge: 'b', group: null, sbcs });
const apartado = (sections: SbcSection[]): Apartado => ({ key: 'players', title: 'Jugadores', sections, sbcCount: 0 });
const NOW = Date.UTC(2026, 11, 8, 12);
const iso = (daysAgo: number) => new Date(NOW - daysAgo * 86_400_000).toISOString();

describe('SBC browser helpers', () => {
  it('a group or SBC is new for 2 days after it first showed up; unknown ones never are', () => {
    const seen = { 'sbcg:1': iso(1.5), 'sbcg:2': iso(2.5) };
    expect(isNewSeen(seen, 'sbcg:1', NOW)).toBe(true);
    expect(isNewSeen(seen, 'sbcg:2', NOW)).toBe(false);
    expect(isNewSeen(seen, 'sbcg:3', NOW)).toBe(false);
  });

  it('groups are tiles, loose SBCs are one tile each', () => {
    const items = apartadoItems(apartado([group(1, [sbc(10), sbc(11)]), loose([sbc(20), sbc(21)])]));
    expect(items.map((i) => i.key)).toEqual(['g1', 's20', 's21']);
    expect(items[1].sbc?.id).toBe(20);
  });

  it('newest first: by first-seen date, then by id', () => {
    const items = apartadoItems(apartado([group(1, []), group(2, []), group(3, [])]));
    expect(newestFirst(items, { 'sbcg:1': iso(1) }).map((i) => i.id)).toEqual([1, 3, 2]);
    expect(sbcItems(group(1, [sbc(5), sbc(9), sbc(7)]), {}).map((i) => i.id)).toEqual([9, 7, 5]);
  });

  it('the picture of a tile is its card reward, else its first reward; the apartado shows the 3 newest', () => {
    const card = { type: 'card', amount: 1, ids: ['id1'] };
    const withCard = group(1, [sbc(10)], [card]);
    expect(leadReward(apartadoItems(apartado([withCard]))[0])).toBe(card);
    const items = apartadoItems(apartado([group(4, [sbc(40)]), group(3, [sbc(30)]), group(2, [sbc(20)]), group(1, [sbc(10)])]));
    expect(previewRewards(items)).toHaveLength(3);
  });
});
