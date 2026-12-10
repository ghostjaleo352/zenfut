import type { FatalData, Formation, ObjectiveGroup, Player, SbcCondition } from '../data/types';
import type { ElementBonus, FatalMode } from './fatal';
import { fatalMaxIcons, fnv, toEntry, type FatalSquadEntry } from './fatalSquads';
import { DEFAULT_SEED, finalRivals, generate, shownStats, type GeneratorInput, type ProgressFn } from './optimizer';

/**
 * Objective squads (Generador > Objetivos): for each Fatal Sim / Fatal My Club objective of the week ("Gana 7 duelos en
 * Fatal My Club con jugadores del Leverkusen"), ONE squad on ONE of that mode's plantillas, the one where the objective is
 * the most doable with the user's cards (user's decision 10-12-2026):
 * - a position ("con MCO") → only the formations with the most slots of that position;
 * - a club / league / nation / colour → as many of those cards as can still win (the search gives them a steering boost
 *   that only exists in the search; the squad is then measured with the plantilla's real bonuses);
 * - "al menos N" → never fewer than N of them.
 * Every plantilla of the mode is tried; the one that wins the most (real stats, a small bonus per objective card) is kept.
 * Fatal Draft objectives are neither Sim nor My Club: they are left out.
 */

export const OBJECTIVE_SQUADS_VERSION = 1;
/** A shorter search than the Fatal squads (1500 + the 3-5 card polish): one objective tries up to 7 plantillas (~15 s each). */
export const OBJECTIVE_ITERATIONS = 500;
/** Search-only boost of the objective's cards (att / ctl / def each): enough to prefer them, measured without it. */
export const STEER_BOOST = 3;
/** Each objective card is worth this much win rate when two plantillas are compared (more cards = faster objective). */
export const COUNT_WEIGHT = 0.01;

const STEERED_KINDS = new Set(['club', 'league', 'nation', 'color']);

export interface ObjectiveTarget {
  groupId: string;
  taskId: number;
  mode: FatalMode;
  category: string;
  condition: SbcCondition | null;
}

/** The Fatal mode an objective is played in, or null (Fatal Draft, packs, drafts…). */
export function objectiveMode(category: string): FatalMode | null {
  if (category.startsWith('fatalMyClub')) return 'myclub';
  if (category.startsWith('fatalSim')) return 'sim';
  return null;
}

/** Every Sim / My Club objective of the groups, in the groups' order. */
export function objectiveTargets(groups: readonly ObjectiveGroup[]): ObjectiveTarget[] {
  return groups.flatMap((g) => g.tasks.flatMap((task): ObjectiveTarget[] => {
    const mode = objectiveMode(task.category);
    return mode ? [{ groupId: g.id, taskId: task.id, mode, category: task.category, condition: task.condition }] : [];
  }));
}

export const targetKey = (t: Pick<ObjectiveTarget, 'groupId' | 'taskId'>): string => `${t.groupId}:${t.taskId}`;

/** True when the card counts for the objective's condition. */
export function matchesCondition(p: Player, c: SbcCondition | null): boolean {
  if (!c) return false;
  const attr = c.attr ?? '';
  switch (c.type) {
    case 'club': return String(p.clubId) === attr;
    case 'league': return String(p.leagueId) === attr;
    case 'nation': return String(p.nationId) === attr;
    case 'color': return p.color === attr;
    case 'position': return p.pos === attr;
    default: return false;
  }
}

/** How many objective cards the squad must hold at least ("min N" of a card kind or a position; anything else asks for none). */
export function requiredCount(c: SbcCondition | null): number {
  if (!c || (c.op ?? 'min') !== 'min') return 0;
  if (!STEERED_KINDS.has(c.type) && c.type !== 'position') return 0;
  return Math.max(1, c.value ?? 1);
}

/** The search-only bonus that pulls the objective's cards into the squad (none for a position or no condition). */
export function steerBonus(c: SbcCondition | null): ElementBonus | null {
  if (!c || !STEERED_KINDS.has(c.type)) return null;
  const kind = c.type as ElementBonus['kind'];
  const id = kind === 'color' ? c.attr ?? '' : Number(c.attr);
  return { kind, id, att: STEER_BOOST, ctl: STEER_BOOST, def: STEER_BOOST };
}

/** A position objective: only the formations with the most slots of it (all of them when no formation has one). */
export function objectiveFormations(formations: readonly Formation[], c: SbcCondition | null): Formation[] {
  if (c?.type !== 'position') return [...formations];
  const slotsOf = (f: Formation) => f.slots.filter((s) => s === c.attr).length;
  const most = Math.max(0, ...formations.map(slotsOf));
  return most === 0 ? [...formations] : formations.filter((f) => slotsOf(f) === most);
}

/** The user's cards as they play under one cap: LTM at their rating, evolved cards added, cards they lack left out. */
export interface ObjectiveCards {
  overridesFor(cap: number): Player[];
  additions: readonly Player[];
  excludeIds: readonly string[];
}

/** One plantilla tried for one objective. `entry` null = it cannot be done there. */
export interface ObjectiveCandidate { index: number; entry: FatalSquadEntry | null; count: number; score: number }

const none = (index: number): ObjectiveCandidate => ({ index, entry: null, count: 0, score: Number.NEGATIVE_INFINITY });

/** Objective cards (distinct real players) the user can field under the cap: rules a plantilla out before any search. */
export function availableCount(players: readonly Player[], cards: ObjectiveCards, cap: number, c: SbcCondition | null): number {
  const excluded = new Set(cards.excludeIds);
  const overrides = new Map(cards.overridesFor(cap).map((p) => [p.id, p]));
  const pool = [...players.map((p) => overrides.get(p.id) ?? p), ...cards.additions];
  return new Set(pool.filter((p) => p.rating <= cap && !excluded.has(p.id) && matchesCondition(p, c)).map((p) => p.baseId)).size;
}

/** The squad of one objective on one plantilla of its mode, measured with the plantilla's real bonuses. */
export function objectiveCandidate(
  players: readonly Player[], formations: readonly Formation[], fatal: FatalData, target: ObjectiveTarget, index: number,
  cards: ObjectiveCards, onProgress?: ProgressFn, iterations = OBJECTIVE_ITERATIONS,
): ObjectiveCandidate {
  const plantilla = fatal[target.mode].plantillas[index];
  if (!plantilla) return none(index);
  const need = requiredCount(target.condition);
  if (need > 0 && availableCount(players, cards, plantilla.cap, target.condition) < need) return none(index);
  const real: GeneratorInput = {
    formation: null, ovrMin: 0, ovrMax: plantilla.cap, bonuses: plantilla.bonuses, mode: target.mode, opponentMaxOvr: plantilla.cap,
    seed: DEFAULT_SEED, maxIcons: fatalMaxIcons(target.mode, plantilla.cap), poolOverrides: cards.overridesFor(plantilla.cap),
    poolAdditions: cards.additions, excludeIds: cards.excludeIds, iterations, deepPolish: false,
  };
  const steer = steerBonus(target.condition);
  const result = generate(
    players, objectiveFormations(formations, target.condition), steer ? { ...real, bonuses: [...real.bonuses, steer] } : real, onProgress,
  );
  if (!result.option || !result.formation) return none(index);
  const squad = result.option.players;
  const count = squad.filter((p) => matchesCondition(p, target.condition)).length;
  if (count < need) return none(index);
  const stats = shownStats(target.mode, result.formation.slots, squad, plantilla.bonuses, finalRivals(players, formations, real), DEFAULT_SEED);
  const entry = toEntry({ ...result, option: { ...result.option, stats } });
  return { index, entry, count, score: stats.win + stats.draw / 2 + COUNT_WEIGHT * count };
}

/** The plantilla to play the objective on: the best score, the lower plantilla on a tie; null when none can do it. */
export function pickCandidate(candidates: readonly ObjectiveCandidate[]): ObjectiveCandidate | null {
  const doable = candidates.filter((c) => c.entry !== null);
  if (!doable.length) return null;
  return doable.reduce((best, c) => (c.score > best.score || (c.score === best.score && c.index < best.index) ? c : best));
}

/** Fingerprint of an objectives run: the squads key (cards, week, user's cards) and the objectives themselves. */
export function objectiveSquadsKey(squadsKey: string, targets: readonly ObjectiveTarget[]): string {
  const text = `${OBJECTIVE_SQUADS_VERSION}|${squadsKey}|${JSON.stringify(targets)}`;
  return `obj${OBJECTIVE_SQUADS_VERSION}-${fnv(text, 0x811c9dc5).toString(16)}${fnv(text, 0x01000193).toString(16)}`;
}

/** One unit of work: one objective (index in the targets) on one plantilla of its mode. */
export interface ObjectiveTask { target: number; index: number }

export const objectiveTasks = (targets: readonly ObjectiveTarget[], fatal: FatalData): ObjectiveTask[] =>
  targets.flatMap((t, target) => fatal[t.mode].plantillas.map((_, index) => ({ target, index })));

export const objectiveTaskId = (t: ObjectiveTask): string => `${t.target}:${t.index}`;
