import type { FatalData, Formation, Player } from '../data/types';
import { readPartialBest, type BestEntry } from './bestFile';
import {
  FATAL_MODES, fromEntry, plantillaCards, toEntry, type CardLookup, type FatalSquadEntry, type LtmChoice, type PartialFatalSquadsFile,
} from './fatalSquads';
import type { GeneratorResult } from './optimizer';
import type { FatalMode } from './fatal';
import { preferBest } from './squadRank';

/**
 * The Best floor: the Best squads (fatal_best.json) are searched apart, with every card of the game, LTM at their max and
 * the elite final stages. When the user can field the Best squad of a plantilla exactly (no missing card, and every
 * LTM / evolved card in it plays the same way for the user) and it scores higher, the user's squad becomes that one.
 * So with the cards available the Fatal squads are never below the Best ones (the searches are heuristic and can differ).
 */

/** What makes two versions of a card play the same in a squad. */
const SAME_KEYS = ['rating', 'pos', 'PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY', 'att', 'ctl', 'def', 'nationId', 'leagueId', 'clubId'] as const;

export function samePlay(a: Player, b: Player): boolean {
  return SAME_KEYS.every((k) => a[k] === b[k]) && a.alt.join() === b.alt.join();
}

/** The Best squad of a plantilla rebuilt with the user's own cards, or null when the user cannot field it exactly. */
function fieldableBest(
  entry: BestEntry, missing: ReadonlySet<string>, mine: CardLookup, byId: ReadonlyMap<string, Player>, formations: readonly Formation[],
): GeneratorResult | null {
  const custom = new Map(entry.custom.map((c) => [c.card.id, c.card]));
  const fits = entry.ids.every((id) => {
    const theirs = custom.get(id) ?? byId.get(id);
    const own = mine.get(id);
    return !missing.has(id) && theirs !== undefined && own !== undefined && samePlay(own, theirs);
  });
  if (!fits) return null;
  const plain: FatalSquadEntry = { ...entry };
  delete (plain as Partial<BestEntry>).custom;
  return fromEntry(plain, mine, formations);
}

/** One mode of the file with each plantilla raised to its Best squad when that is fieldable and better. */
function floorMode(
  mode: FatalMode, entries: readonly (FatalSquadEntry | null)[], bestEntries: readonly (BestEntry | null)[],
  ctx: { fatal: FatalData; byId: ReadonlyMap<string, Player>; formations: readonly Formation[]; ltm: LtmChoice | null; evoCards: readonly Player[]; missing: ReadonlySet<string> },
): (FatalSquadEntry | null)[] {
  return entries.map((entry, i) => {
    const bestEntry = bestEntries[i];
    if (!entry || !bestEntry) return entry;
    const p = ctx.fatal[mode].plantillas[i];
    const mine = plantillaCards(ctx.byId, ctx.ltm, ctx.evoCards, p.cap);
    const own = fromEntry(entry, mine, ctx.formations);
    const theirs = fieldableBest(bestEntry, ctx.missing, mine, ctx.byId, ctx.formations);
    if (!own || !theirs) return entry;
    return preferBest(own, theirs) === theirs ? toEntry(theirs) : entry;
  });
}

/** For one plantilla: its Best squad as the user can field it exactly (their own versions of the cards), or null. */
export type BestFieldable = (mode: FatalMode, index: number) => GeneratorResult | null;

/**
 * Lookup of the Best squads the user can field, built once per computation (worker or page). null when `best` is not the
 * Best file of these data (`bestKey`), or is not complete: the Fatal squads wait for the whole Best set.
 */
export function bestFieldableLookup(
  best: unknown, bestKey: string | undefined, fatal: FatalData, byId: ReadonlyMap<string, Player>, formations: readonly Formation[],
  ltm: LtmChoice | null, evoCards: readonly Player[], missingIds: readonly string[],
): BestFieldable | null {
  const file = bestKey ? readPartialBest(best, bestKey, fatal) : null;
  if (!file || FATAL_MODES.some((mode) => file[mode].some((e) => e === null))) return null;
  const missing = new Set(missingIds);
  return (mode, index) => {
    const entry = file[mode][index];
    const p = fatal[mode].plantillas[index];
    if (!entry || !p) return null;
    return fieldableBest(entry, missing, plantillaCards(byId, ltm, evoCards, p.cap), byId, formations);
  };
}

/**
 * The file with every plantilla at least as good as the Best squad the user can field. `best` must be the Best file of
 * these data (`bestKey`); anything else leaves the file untouched (the same object comes back when nothing changes).
 */
export function withBestFloor(
  file: PartialFatalSquadsFile, best: unknown, bestKey: string, fatal: FatalData, byId: ReadonlyMap<string, Player>,
  formations: readonly Formation[], ltm: LtmChoice | null, evoCards: readonly Player[], missingIds: readonly string[],
): PartialFatalSquadsFile {
  const bestFile = readPartialBest(best, bestKey, fatal);
  if (!bestFile) return file;
  const ctx = { fatal, byId, formations, ltm, evoCards, missing: new Set(missingIds) };
  const next = { ...file, sim: floorMode('sim', file.sim, bestFile.sim, ctx), myclub: floorMode('myclub', file.myclub, bestFile.myclub, ctx) };
  const changed = FATAL_MODES.some((mode) => next[mode].some((e, i) => e !== file[mode][i]));
  return changed ? next : file;
}
