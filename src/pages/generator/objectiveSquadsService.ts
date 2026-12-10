import { useSyncExternalStore } from 'react';
import { BRAND } from '../../brand';
import type { DataBundle, Player } from '../../data/types';
import { userCardsSignature, withLtmKey, type LtmChoice } from '../../engine/fatalSquads';
import {
  objectiveSquadsKey, objectiveTargets, objectiveTaskId, objectiveTasks, pickCandidate, targetKey, type ObjectiveCandidate,
  type ObjectiveTarget, type ObjectiveTask,
} from '../../engine/objectiveSquads';
import { poolSize, runPool, type PoolRun, type SpawnPoolWorker } from '../../engine/taskPool';
import type { LtmRatings } from '../../lib/cards/ltmRatings';
import { IS_WEB } from '../../lib/platform/platform';
import { browserStorage, readStored, writeStoredJson } from '../../lib/storage/browserStorage';
import { t } from '../../lib/i18n';
import type { InitObjectivesRequest, ObjectivesMessage } from '../../workers/objectivesProtocol';
import ObjectivesWorker from '../../workers/objectives.worker.ts?worker&inline';
import { baseKeyOf } from './fatalSquadsService';

/**
 * Generador > Objetivos: the squads of the week's Fatal Sim / My Club objectives (engine/objectiveSquads.ts), made with the
 * user's cards. They are the last thing computed: they only start once the Best set and the user's Fatal squads are done
 * (`ready`). Every finished objective × plantilla is kept in localStorage, so leaving the app never loses the work.
 */

export interface ObjectiveSquadsInputs {
  data: DataBundle;
  ltmRatings: LtmRatings;
  evoCards: readonly Player[];
  missingIds: readonly string[];
  /** True once everything else is computed (Best and the user's Fatal squads): only then the objectives start. */
  ready: boolean;
}

/** Per objective (targetKey): the chosen plantilla, null when none of them can do it, undefined while it is computed. */
export type ObjectiveResults = Readonly<Record<string, ObjectiveCandidate | null | undefined>>;

export interface ObjectiveSquadsState {
  status: 'idle' | 'waiting' | 'computing' | 'done' | 'error';
  targets: readonly ObjectiveTarget[];
  results: ObjectiveResults;
  /** The user's LTM choice the squads were made with (the detail needs it to show the cards as they play). */
  ltm: LtmChoice | null;
  progress: { done: number; total: number };
  error: string | null;
}

const STORAGE_KEY = `${BRAND.storagePrefix}.objectiveSquads`;
interface CacheFile { key: string; candidates: Record<string, ObjectiveCandidate> }

const INITIAL: ObjectiveSquadsState = { status: 'idle', targets: [], results: {}, ltm: null, progress: { done: 0, total: 0 }, error: null };
let state: ObjectiveSquadsState = INITIAL;
const listeners = new Set<() => void>();
let activeKey: string | null = null;
let run: PoolRun | null = null;

function publish(next: ObjectiveSquadsState): void {
  state = next;
  listeners.forEach((l) => l());
}

/** A stored candidate back to shape (JSON turns the -Infinity score of an impossible plantilla into null). */
function asCandidate(raw: unknown): ObjectiveCandidate | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<ObjectiveCandidate>;
  if (typeof c.index !== 'number') return null;
  const entry = c.entry && typeof c.entry === 'object' && Array.isArray(c.entry.ids) ? c.entry : null;
  return { index: c.index, entry, count: typeof c.count === 'number' ? c.count : 0, score: entry && typeof c.score === 'number' ? c.score : Number.NEGATIVE_INFINITY };
}

function readCache(key: string): Record<string, ObjectiveCandidate> {
  return readStored(browserStorage(), STORAGE_KEY, (raw) => {
    const file = raw ? (JSON.parse(raw) as Partial<CacheFile>) : null;
    if (!file || file.key !== key || !file.candidates || typeof file.candidates !== 'object') return {};
    return Object.fromEntries(Object.entries(file.candidates).flatMap(([id, c]) => {
      const candidate = asCandidate(c);
      return candidate ? [[id, candidate]] : [];
    }));
  }, {});
}

/** The chosen plantilla of every objective whose plantillas are all tried. */
function resultsOf(targets: readonly ObjectiveTarget[], tasks: readonly ObjectiveTask[], known: Record<string, ObjectiveCandidate>): ObjectiveResults {
  return Object.fromEntries(targets.map((target, i) => {
    const own = tasks.filter((task) => task.target === i).map((task) => known[objectiveTaskId(task)]);
    return [targetKey(target), own.every((c) => c !== undefined) ? pickCandidate(own) : undefined];
  }));
}

function spawnWorker(init: InitObjectivesRequest): SpawnPoolWorker<ObjectiveTask, ObjectiveCandidate> {
  return (events) => {
    const w = new ObjectivesWorker();
    w.onmessage = (event: MessageEvent<ObjectivesMessage>) => {
      const msg = event.data;
      if (msg.type === 'error') events.onFailure(msg.message);
      else events.onReply(msg);
    };
    w.onerror = (event: ErrorEvent) => events.onFailure(event.message || t('fatal.status.stopped'));
    w.postMessage(init);
    return { post: (request) => w.postMessage(request), terminate: () => w.terminate() };
  };
}

function cancel(): void {
  run?.cancel();
  run = null;
}

/** Called by App whenever the inputs change: shows what is known and computes the rest once `ready`. */
export function configureObjectiveSquads(inputs: ObjectiveSquadsInputs | null): void {
  if (!inputs) {
    cancel();
    activeKey = null;
    publish(INITIAL);
    return;
  }
  const { data, ltmRatings, evoCards, missingIds, ready } = inputs;
  const choice: LtmChoice = { ltm: data.ltm, ratings: ltmRatings };
  const sig = userCardsSignature(choice, evoCards, missingIds);
  const ltm = sig ? choice : null;
  const targets = objectiveTargets(data.objectives?.groups ?? []);
  const key = objectiveSquadsKey(withLtmKey(baseKeyOf(data), sig), targets);
  if (key === activeKey && run) return; // already computing these
  cancel();
  activeKey = key;

  const tasks = objectiveTasks(targets, data.fatal);
  const known = readCache(key);
  const done = () => tasks.filter((task) => known[objectiveTaskId(task)] !== undefined).length;
  const snapshot = (status: ObjectiveSquadsState['status'], error: string | null = null): ObjectiveSquadsState => ({
    status, targets, results: resultsOf(targets, tasks, known), ltm, progress: { done: done(), total: tasks.length }, error,
  });
  const pending = tasks.filter((task) => known[objectiveTaskId(task)] === undefined);
  if (!pending.length) return publish(snapshot('done'));
  if (!ready) return publish(snapshot('waiting'));

  publish(snapshot('computing'));
  const init: InitObjectivesRequest = {
    type: 'initObjectives', players: [...data.players], formations: [...data.formations], fatal: data.fatal, targets,
    ltm, evoCards: [...evoCards], missingIds: [...missingIds],
  };
  const cores = typeof navigator === 'undefined' ? undefined : navigator.hardwareConcurrency;
  const mine = () => activeKey === key;
  const current = runPool<ObjectiveTask, ObjectiveCandidate>({
    tasks: pending, size: poolSize(cores, IS_WEB), spawn: spawnWorker(init),
    onResult: (task, candidate) => {
      if (!mine()) return;
      known[objectiveTaskId(task)] = candidate;
      writeStoredJson(browserStorage(), STORAGE_KEY, { key, candidates: known } satisfies CacheFile);
      publish(snapshot('computing'));
    },
  });
  run = current;
  current.promise
    .then(() => { if (mine()) publish(snapshot('done')); })
    .catch((err: unknown) => { if (mine()) publish(snapshot('error', err instanceof Error ? err.message : String(err))); })
    .finally(() => { if (run === current) run = null; });
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const getSnapshot = (): ObjectiveSquadsState => state;

/** The objective squads (see configureObjectiveSquads); safe in any page, it only reads the shared state. */
export function useObjectiveSquads(): ObjectiveSquadsState {
  return useSyncExternalStore(subscribe, getSnapshot);
}
