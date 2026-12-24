import { describe, expect, it } from 'vitest';
import type { DraftLeague } from '../data/types';
import { draftExtraFromServer, draftLeaguesFromServer } from './convert';
import type { FsDocument } from './firestore';

const s = (v: string) => ({ stringValue: v });
const n = (v: number) => ({ integerValue: String(v) });
const map = (fields: Record<string, unknown>) => ({ mapValue: { fields } });
const arr = (values: unknown[]) => ({ arrayValue: { values } });
const doc = (id: string, fields: Record<string, unknown>): FsDocument => ({ name: `projects/p/databases/(default)/documents/draftLeagues/${id}`, fields } as FsDocument);
const card = (id: string, rating: number, packable: number) => map({ id: s(id), rating: n(rating), packable: n(packable), leagueId: n(68) });
const league = (id: string, name: string, extra: Record<string, unknown> = {}) => doc(id, {
  name: s(name), badgeUrl: s('https://cdn.example/27/draftCups/superLigBadge.png'),
  players: arr([card('id071', 94, -8), card('id069', 91, -10), card('id070', 92, -9)]),
  rewards: arr([map({ type: s('random_special_5'), amount: n(1) }), map({ type: s('90_special'), amount: n(3) }), map({ type: s('coins'), amount: n(90000) })]),
  ...extra,
});
const builtIn: DraftLeague[] = [{ id: 'seriea', name: 'Serie A', leagueId: 31, badge: 'draft_league_badge_seriea.webp', rewards: [], extras: [] }];

describe('draft leagues from the server', () => {
  it('adds a server league before the built-in ones, cards sorted by rating with their era', () => {
    const out = draftLeaguesFromServer([league('27_4', 'Süper Lig')], builtIn);
    expect(out.map((l) => l.id)).toEqual(['server_27_4', 'seriea']);
    expect(out[0]).toMatchObject({ name: 'Süper Lig', leagueId: 68, badge: null, badgeSbc: 'superLigBadge' });
    expect(out[0].rewards).toEqual([
      { wins: 1, era: 'future', playerId: 'id069' },
      { wins: 2, era: 'present', playerId: 'id070' },
      { wins: 3, era: 'past', playerId: 'id071' },
    ]);
    expect(out[0].extras).toEqual([
      { kind: 'item', label: '5X Random Special', count: 1, image: 'pack_random_special_5.webp' },
      { kind: 'pack', label: '90+', count: 3, image: 'pack_90_special.webp' },
      { kind: 'coins', amount: 90000 },
    ]);
  });

  it('newest server league first; skips a league already built in or without 3 cards', () => {
    const out = draftLeaguesFromServer([
      league('27_4', 'Süper Lig'), league('27_5', 'Eredivisie'), league('27_6', 'serie a'),
      league('27_7', 'Ligue 1', { players: arr([card('x', 90, -9)]) }),
    ], builtIn);
    expect(out.map((l) => l.name)).toEqual(['Eredivisie', 'Süper Lig', 'Serie A']);
  });

  it('drops an unsafe badge name and unknown rewards', () => {
    const out = draftLeaguesFromServer([league('27_4', 'Süper Lig', { badgeUrl: s('https://cdn.example/a/b%20c.png') })], []);
    expect(out[0].badgeSbc).toBeUndefined();
    expect(draftExtraFromServer({ type: 'mystery', amount: 1 })).toBeNull();
    expect(draftExtraFromServer({ type: 'token_95', amount: 1 })).toEqual({ kind: 'pick', rating: 95, count: 1 });
  });
});
