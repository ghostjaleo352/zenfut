import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rowsToPlayers } from '../data/store';
import type { LtmData, Player } from '../data/types';
import { formatPoints } from '../lib/cards/ltmView';
import {
  clampLtmRating, costTable, LTM_STATS, ltmCardAt, ltmCardsForCap, ltmDataProblems, ltmRatingForCap, rivalPlayersWithLtm, upgradeCost,
} from './ltm';

const dataDir = resolve(__dirname, '../../data');
const load = <T,>(f: string): T => JSON.parse(readFileSync(resolve(dataDir, f), 'utf-8')) as T;
const raw = load<{ cols: string[]; rows: unknown[][] }>('players.json');
const players: Player[] = rowsToPlayers(raw.cols, raw.rows);
const byId = new Map(players.map((p) => [p.id, p]));
const ltm = load<LtmData>('ltm.json');
const card = (name: string) => ltm.cards.find((c) => c.name === name)!;

describe('LTM data (real game data)', () => {
  it('6 cards (Comuzzo arrived with 27.0.6, Ethan Mbappe and Esposito with 27.2), each with its base card in players.json and a full stats table', () => {
    expect(ltm.cards.map((c) => c.name)).toEqual(['Ethan Mbappe', 'Esposito', 'Comuzzo', 'Ngumoha', 'Xavi Espart', 'Karetsas']);
    const maxOf: Record<string, number> = { 'Ethan Mbappe': 97, Esposito: 97 };
    for (const c of ltm.cards) {
      const base = byId.get(c.id)!;
      expect(base).toMatchObject({ color: 'ltm', rating: c.startRating });
      expect(c.maxRating).toBe(maxOf[c.name] ?? 96);
      expect(Object.keys(c.statsByRating).map(Number).sort((a, b) => a - b).at(-1)).toBe(c.maxRating);
    }
    expect(ltmDataProblems(ltm, byId)).toEqual([]);
  });

  it('reports a missing base card, stats row or step cost', () => {
    const c = card('Karetsas');
    const { 90: _gone, ...stats } = c.statsByRating;
    const { 80: _cost, ...costs } = ltm.costToNext;
    const broken: LtmData = { cards: [{ ...c, statsByRating: stats }, { ...c, id: 'nope' }], costToNext: costs };
    expect(ltmDataProblems(broken, byId)).toEqual([
      'Karetsas: faltan las stats con media 90',
      'Karetsas: falta el coste de 80 a 81',
      'Karetsas: no está en la lista de jugadores',
      'Karetsas: falta el coste de 80 a 81',
    ]);
  });

  it('reports a wrong range, a base card at another rating and non-numeric stats or costs', () => {
    const c = card('Xavi Espart');
    const badStats = { ...c.statsByRating, 70: { ...c.statsByRating[70], PAC: Number.NaN } };
    const broken: LtmData = {
      cards: [{ ...c, startRating: 68, statsByRating: badStats }, { ...c, maxRating: 67 }],
      costToNext: { ...ltm.costToNext, 90: -5 },
    };
    expect(ltmDataProblems(broken, byId)).toEqual([
      'Xavi Espart: la carta tiene media 67, no 68',
      'Xavi Espart: stats no válidas con media 70',
      'Xavi Espart: falta el coste de 90 a 91',
      'Xavi Espart: rango de media no válido (67–67)',
    ]);
  });

  it('no stat ever drops when the rating goes up (from the original card to the first row too)', () => {
    for (const c of ltm.cards) {
      const base = byId.get(c.id)!;
      expect(LTM_STATS.every((k) => c.statsByRating[c.startRating + 1][k] >= base[k])).toBe(true);
      for (let r = c.startRating + 1; r <= c.maxRating; r += 1) {
        expect(LTM_STATS.every((k) => c.statsByRating[r][k] >= c.statsByRating[r - 1][k])).toBe(true);
      }
    }
  });
});

describe('LTM card at a rating [R5/d.n, R5/d.a]', () => {
  const ngumoha = card('Ngumoha');
  const base = byId.get(ngumoha.id)!;

  it('start rating = the original game card (not the first table row)', () => {
    expect(ltmCardAt(base, ngumoha, 75)).toBe(base);
    expect(base).toMatchObject({ ctl: 71, def: 37 });
    expect(ngumoha.statsByRating[75]).toMatchObject({ ctl: 73, def: 40 });
  });

  it('upgraded ratings take all 9 stats from the table; base untouched', () => {
    const up = ltmCardAt(base, ngumoha, 96);
    expect(up).toMatchObject({ rating: 96, ...ngumoha.statsByRating[96], name: 'Ngumoha', cardBg: base.cardBg, pos: 'LM' });
    expect(base.rating).toBe(75);
    expect(ltmCardAt(base, ngumoha, 80)).toMatchObject({ rating: 80, PAC: 91, att: 81, ctl: 78, def: 45 });
  });

  it('clamps to the card range', () => {
    expect(clampLtmRating(ngumoha, 60)).toBe(75);
    expect(clampLtmRating(ngumoha, 99)).toBe(96);
    expect(ltmCardAt(base, ngumoha, 120).rating).toBe(96);
    expect(ltmCardAt(base, ngumoha, 10)).toBe(base);
    expect(clampLtmRating(ngumoha, Number.NaN)).toBe(75);
  });

  it('a missing stats row throws instead of showing a wrong card', () => {
    const { 80: _gone, ...stats } = ngumoha.statsByRating;
    expect(() => ltmCardAt(base, { ...ngumoha, statsByRating: stats }, 80)).toThrow('Ngumoha: faltan las stats con media 80');
  });
});

describe('LTM points [g5/C$a.i]', () => {
  // 27.2 raised the costs (75 → 76 was 2,200 points in 27.0–27.1, now 2,700) and the table now goes up to 98 → 99.
  it('cost from r to r+1 is costToNext[r]; ranges add up', () => {
    expect(upgradeCost(ltm.costToNext, 75, 76)).toBe(2700);
    expect(upgradeCost(ltm.costToNext, 75, 75)).toBe(0);
    expect(upgradeCost(ltm.costToNext, 75, 77)).toBe(2700 + 3100);
    expect(upgradeCost(ltm.costToNext, 75, 96)).toBe(328200);
    expect(upgradeCost(ltm.costToNext, 67, 96)).toBe(337950);
    expect(upgradeCost(ltm.costToNext, 76, 96)).toBe(325500);
    expect(upgradeCost(ltm.costToNext, 74, 97)).toBe(385400);
    expect(upgradeCost(ltm.costToNext, 77, 97)).toBe(377400);
  });

  it('a missing step makes the total unknown (null), never a smaller number', () => {
    const { 80: _gone, ...costs } = ltm.costToNext;
    expect(upgradeCost(costs, 75, 90)).toBeNull();
    expect(upgradeCost(costs, 81, 90)).not.toBeNull();
    expect(costTable({ ...ltm, costToNext: costs }).find((r) => r.from === 85)!.cumulative).toEqual([null, null, null, null, null, null]);
  });

  it('table: one row per game step, cumulative points per card only inside its range', () => {
    const rows = costTable(ltm);
    expect(rows[0]).toMatchObject({ from: 64, to: 65, cost: 200 });
    expect(rows.at(-1)).toMatchObject({ from: 98, to: 99, cost: 75000 });
    // Columns follow ltm.cards: Ethan Mbappe (74→97), Esposito (77→97), Comuzzo (75), Ngumoha (75), Xavi Espart (67), Karetsas (76).
    expect(rows.find((r) => r.from === 75)!.cumulative).toEqual([2200 + 2700, null, 2700, 2700, 12450, null]);
    expect(rows.find((r) => r.from === 76)!.cumulative[5]).toBe(3100);
    expect(rows.find((r) => r.from === 77)!.cumulative[1]).toBe(3600);
    expect(rows.find((r) => r.from === 66)!.cumulative).toEqual([null, null, null, null, null, null]);
    expect(rows.find((r) => r.from === 97)!.cumulative).toEqual([null, null, null, null, null, null]);
    expect(rows.find((r) => r.from === 96)!.cumulative).toEqual([385400, 377400, null, null, null, null]);
  });

  it('points are written with a dot every 3 digits, also for 4-digit numbers', () => {
    expect([0, 150, 2200, 10200, 263400, 1234567].map(formatPoints)).toEqual(['0', '150', '2.200', '10.200', '263.400', '1.234.567']);
    expect(formatPoints(-2500)).toBe('−2.500');
  });
});

describe('LTM cards under a Fatal rating cap', () => {
  const comuzzo = card('Comuzzo');
  const base = byId.get(comuzzo.id)!;

  it('a maxed card can be lowered to any rating: it plays at the cap (or at its max when the cap is higher)', () => {
    expect(ltmRatingForCap(comuzzo, 96, 90)).toBe(90);
    expect(ltmRatingForCap(comuzzo, 96, 99)).toBe(96);
    expect(ltmRatingForCap(comuzzo, 96, 75)).toBe(75);
    expect(ltmRatingForCap(comuzzo, 96, 70)).toBeNull(); // below its lowest rating
  });

  it('a card that is not maxed keeps its saved rating, and only fits caps at or above it', () => {
    expect(ltmRatingForCap(comuzzo, 80, 90)).toBe(80);
    expect(ltmRatingForCap(comuzzo, 80, 78)).toBeNull();
    expect(ltmRatingForCap(comuzzo, 75, 75)).toBe(75);
  });

  it('cards for a cap: the maxed card at the cap with that rating\'s stats; one that cannot fit comes back above the cap', () => {
    const ratings = Object.fromEntries(ltm.cards.map((c) => [c.id, c.startRating]));
    const forCap = ltmCardsForCap(ltm, byId, { ...ratings, [comuzzo.id]: 96, [card('Karetsas').id]: 85 }, 82);
    expect(forCap.find((p) => p.id === comuzzo.id)).toEqual(ltmCardAt(base, comuzzo, 82));
    expect(forCap.find((p) => p.id === card('Karetsas').id)!.rating).toBe(85); // dropped by the cap filter
    expect(forCap.find((p) => p.id === card('Ngumoha').id)).toBe(byId.get(card('Ngumoha').id));
  });
});

describe('rivalPlayersWithLtm (My Club duel guide rivals)', () => {
  it('replaces each LTM game card with the card levelled up to its max when the cap allows it', () => {
    const out = rivalPlayersWithLtm(players, ltm, byId, 99);
    expect(out).toHaveLength(players.length);
    for (const c of ltm.cards) {
      const p = out.find((x) => x.id === c.id)!;
      expect(p.rating).toBe(c.maxRating);
      expect(p.PAC).toBe(c.statsByRating[c.maxRating].PAC);
    }
  });

  it('under a lower cap the LTM card plays at the cap, not at its start rating', () => {
    const c = ltm.cards[0];
    const cap = c.startRating + 5;
    expect(rivalPlayersWithLtm(players, ltm, byId, cap).find((x) => x.id === c.id)!.rating).toBe(cap);
  });

  it('leaves every other card as it is and does not touch the input', () => {
    const before = players.map((p) => p.rating);
    const out = rivalPlayersWithLtm(players, ltm, byId, 99);
    const ltmIds = new Set(ltm.cards.map((c) => c.id));
    out.forEach((p, i) => { if (!ltmIds.has(p.id)) expect(p).toBe(players[i]); });
    expect(players.map((p) => p.rating)).toEqual(before);
  });
});
