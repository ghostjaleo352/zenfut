import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rowsToPlayers } from '../data/store';
import type { EvoData, FatalData, Formation, LtmData, Player } from '../data/types';
import { bestSquadsKey, type BestSquadsFile } from './bestFile';
import { bestFieldableLookup } from './bestFloor';
import { FATAL_MODES, fatalSquadsKey, planFatalSquads, type FatalSquadsFile } from './fatalSquads';
import { preferBest } from './squadRank';
import type { GeneratorResult } from './optimizer';

const dataDir = resolve(__dirname, '../../data');
const read = (f: string) => JSON.parse(readFileSync(resolve(dataDir, f), 'utf-8'));
const raw = read('players.json');
const players: Player[] = rowsToPlayers(raw.cols, raw.rows);
const byId = new Map(players.map((p) => [p.id, p]));
const formations: Formation[] = read('formations.json');
const fatal: FatalData = read('fatal.json');
const evos: EvoData = read('evos.json');
const ltm: LtmData = read('ltm.json');
const defaults: FatalSquadsFile = read('fatal_squads.json');
const best: BestSquadsFile = read('fatal_best.json');
const baseKey = fatalSquadsKey(players, fatal);
const bestKey = bestSquadsKey(baseKey, evos, ltm);

const planWith = (missingIds: string[]) => planFatalSquads(players, formations, fatal, null, {
  baseKey, defaults, missingIds,
  bestFieldable: bestFieldableLookup(best, bestKey, fatal, byId, formations, null, [], missingIds),
});

describe('the Fatal squads start from the Best set', () => {
  it('a plantilla the user’s cards cannot improve takes its Best squad at once when the user can field it', () => {
    const plan = planWith([]);
    const lookup = bestFieldableLookup(best, bestKey, fatal, byId, formations, null, [], [])!;
    let taken = 0;
    for (const mode of FATAL_MODES) fatal[mode].plantillas.forEach((_, i) => {
      if (!lookup(mode, i)) return;
      expect(plan.known(mode, i)?.ids).toEqual(best[mode][i].ids);
      taken += 1;
    });
    expect(taken).toBeGreaterThan(0);
  });

  it('a Best squad with a card the user does not own is not taken', () => {
    const lookup = bestFieldableLookup(best, bestKey, fatal, byId, formations, null, [], [])!;
    const mode = FATAL_MODES.find((m) => fatal[m].plantillas.some((_, i) => lookup(m, i)))!;
    const i = fatal[mode].plantillas.findIndex((_, k) => lookup(mode, k));
    const missing = [best[mode][i].ids[0]];
    expect(planWith(missing).known(mode, i)?.ids ?? null).not.toEqual(best[mode][i].ids);
  });

  it('waits for the whole Best set: a partial or another key gives no lookup', () => {
    expect(bestFieldableLookup({ ...best, sim: [null, ...best.sim.slice(1)] }, bestKey, fatal, byId, formations, null, [], [])).toBeNull();
    expect(bestFieldableLookup(best, `${bestKey}x`, fatal, byId, formations, null, [], [])).toBeNull();
  });
});

describe('preferBest: same shown win % goes to the Best squad', () => {
  const result = (win: number): GeneratorResult => ({
    option: { players: [], chemistry: 33, rating: 80, stats: { win, draw: 0, loss: 1 - win, matches: 2000, margin: 0 } },
    formation: null, formationsTried: 1, message: null,
  });
  it('tie (to the shown tenth of a percent) → Best; strictly more wins → the user’s', () => {
    const own = result(0.8124);
    const theirs = result(0.8121);
    expect(preferBest(own, theirs)).toBe(theirs);
    expect(preferBest(result(0.82), theirs)).not.toBe(theirs);
    expect(preferBest(own, null)).toBe(own);
  });
});
