import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rowsToPlayers } from '../data/store';
import type { FatalData, Formation, Player } from '../data/types';
import { chooseBest, emptyPartialBest, withPartialBestEntry, bestSquadsKey, type BestCandidate, type BestSquadsFile } from './bestFile';
import { BEST_VERSION } from './bestPool';
import { FATAL_SQUADS_VERSION, fatalSquadsKey, slotsDone } from './fatalSquads';
import { generatingNotice } from '../pages/generator/fatalText';

const dataDir = resolve(__dirname, '../../data');
const read = (f: string) => JSON.parse(readFileSync(resolve(dataDir, f), 'utf-8'));
const raw = read('players.json');
const players: Player[] = rowsToPlayers(raw.cols, raw.rows);
const byId = new Map(players.map((p) => [p.id, p]));
const fatal: FatalData = read('fatal.json');
const formations: Formation[] = read('formations.json');
const key = bestSquadsKey(fatalSquadsKey(players, fatal), read('evos.json'), read('ltm.json'));
const formation = formations[0];
const entry = () => ({
  formation: formation.name, ids: players.slice(0, formation.slots.length).map((p) => p.id), rating: 80, chemistry: 33,
  stats: { win: 0.6, draw: 0.1, loss: 0.3 }, formationsTried: 1, message: null, custom: [],
}) as never;
const partialWith = (n: number, extra: Record<string, unknown> = {}) => {
  let f = emptyPartialBest(key, fatal);
  for (let i = 0; i < n; i += 1) f = withPartialBestEntry(f, i < 7 ? 'sim' : 'myclub', i % 7, entry());
  return { ...f, ...extra };
};
const complete = (): BestSquadsFile => ({
  version: FATAL_SQUADS_VERSION, bestVersion: BEST_VERSION, key,
  caps: { sim: fatal.sim.plantillas.map((p) => p.cap), myclub: fatal.myclub.plantillas.map((p) => p.cap) },
  sim: fatal.sim.plantillas.map(entry), myclub: fatal.myclub.plantillas.map(entry),
});
const choose = (shippedFile: unknown, candidates: BestCandidate[]) => chooseBest(shippedFile, candidates, key, fatal, byId, formations);
const NO_RUN = { startedAt: null, updatedAt: null, startDone: null };

describe('chooseBest: only complete sets are shown (no squads appearing one by one)', () => {
  it('shows the shipped file when it is this data’s, ignoring candidates, and hands it on whole', () => {
    const file = complete();
    const shown = choose(file, [{ file: partialWith(3), computing: true }]);
    expect(shown.status).toBe('ready');
    expect(shown.progress).toBeNull();
    expect(shown.complete).toBe(file);
  });

  it('a complete candidate (update folder / cloud) beats a partial one and an old shipped file', () => {
    const old = { ...complete(), key: `${key}x` };
    const done = complete();
    const shown = choose(old, [{ file: partialWith(5), computing: true }, { file: done, computing: false }]);
    expect(shown.status).toBe('ready');
    expect(shown.complete).toBe(done);
  });

  it('while this data’s set is computed, the previous set stays as it is and only the progress moves', () => {
    const old = { ...complete(), key: `${key}x` };
    const shown = choose(old, [{ file: partialWith(3, { startedAt: 100, startDone: 1, updatedAt: 200 }), computing: true }]);
    expect(shown.status).toBe('old');
    expect(slotsDone(shown.squads)).toBe(14);
    expect(shown.complete).toBeNull();
    expect(shown.progress).toEqual({ done: 3, total: 14, computing: true, startedAt: 100, updatedAt: 200, startDone: 1 });
  });

  it('with no previous set nothing is shown, never the finished plantillas of a partial', () => {
    const shown = choose(null, [{ file: partialWith(3), computing: true }]);
    expect(shown.status).toBe('missing');
    expect(shown.squads).toBeNull();
    expect(shown.progress?.done).toBe(3);
  });

  it('picks the candidate with most plantillas done, preferring the one still computing on a tie', () => {
    expect(choose(null, [{ file: partialWith(2), computing: false }, { file: partialWith(4), computing: false }]).progress?.done).toBe(4);
    expect(choose(null, [{ file: partialWith(2), computing: false }, { file: partialWith(2), computing: true }]).progress?.computing).toBe(true);
  });

  it('nobody computing and no partial of this key: progress at 0, not computing', () => {
    expect(choose(null, [{ file: { ...partialWith(3), key: `${key}x` }, computing: true }]).progress).toEqual({ done: 0, total: 14, computing: false, ...NO_RUN });
  });
});

describe('progress notices', () => {
  it('uses the agreed Spanish text', () => {
    expect(generatingNotice(5, 14, true)).toBe('Se están generando tus plantillas (5/14). Puede tardar un rato; van apareciendo a medida que terminan.');
  });
});
