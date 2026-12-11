import { describe, expect, it } from 'vitest';
import type { DraftCup, DraftLeague, Player } from '../../data/types';
import type { DraftLeagueView } from '../objectives/draftView';
import { cupPreview, leaguePreview } from './draftHome';

const card = (id: string, rating: number) => ({ id, rating } as Player);
const league = (id: string, ...ratings: number[]): DraftLeagueView => ({
  league: { id } as DraftLeague,
  rewards: ratings.map((r, i) => ({ wins: i + 1, era: 'future', eraLabel: '', winsLabel: '', player: card(`${id}${i}`, r) })),
});
const ids = (cards: Player[]) => cards.map((c) => c.id);

describe('Draft home: league cards', () => {
  // Newest first, like draft.json: Serie A (Scirea 95), Belgium (Van Himst 92), Championship (Bowen 90).
  const three = [league('it', 93, 95, 94), league('be', 92, 90), league('en', 88, 90)];

  it('shows the best card of each league, the best one first', () => {
    expect(ids(leaguePreview(three))).toEqual(['it1', 'be0', 'en1']);
  });

  it('a new league replaces the lowest-rated card; the best one stays longest', () => {
    expect(ids(leaguePreview([league('new', 89), ...three]))).toEqual(['it1', 'be0', 'new0']);
    // Two new leagues: the second takes the place of the lowest card again (the first new one, 89).
    expect(ids(leaguePreview([league('n2', 91), league('n1', 89), ...three]))).toEqual(['it1', 'be0', 'n20']);
  });

  it('copes with fewer leagues or leagues without a card in the data', () => {
    expect(ids(leaguePreview([league('it', 95)]))).toEqual(['it0']);
    expect(leaguePreview([{ league: { id: 'x' } as DraftLeague, rewards: [] }])).toEqual([]);
  });
});

describe('Draft home: cup cards', () => {
  it('takes the card reward of the 3 newest cups', () => {
    const cup = (id: string): DraftCup => ({ id, name: id, badge: '', boost: null, rewards: [{ type: 'coins', amount: 1 }, { type: 'card', amount: 1, ids: [id] }] });
    expect(cupPreview([cup('a'), cup('b'), cup('c'), cup('d')]).map((r) => r.ids?.[0])).toEqual(['a', 'b', 'c']);
  });
});
