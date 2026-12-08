import { planFatalSquads, type FatalSquadEntry, type FatalSquadsFile } from '../engine/fatalSquads';
import { serveSquadTask } from '../engine/parallelSquads';
import type { SquadPlan } from '../engine/squadPlan';
import { generate } from '../engine/optimizer';
import { bestFieldableLookup } from '../engine/bestFloor';
import type { WorkerMessage, WorkerRequest } from './generatorProtocol';

/** Minimal typing of the dedicated worker scope (the project only loads the DOM lib). */
interface WorkerScope {
  postMessage(message: WorkerMessage): void;
  addEventListener(type: 'message', listener: (event: MessageEvent<WorkerRequest>) => void): void;
}

const scope = self as unknown as WorkerScope;
/** The plan of the Fatal squads this worker solves plantillas of (set by 'initFatal'). */
let fatalPlan: SquadPlan<FatalSquadEntry, FatalSquadsFile> | null = null;

scope.addEventListener('message', (event) => {
  const request = event.data;
  try {
    if (request.type === 'run') {
      const result = generate(request.players, request.formations, request.input, (phase, fraction) => {
        scope.postMessage({ type: 'progress', phase, fraction });
      });
      scope.postMessage({ type: 'result', result });
    } else if (request.type === 'initFatal') {
      const { players, formations, fatal, ltm = null, evoCards = [], missingIds = [] } = request;
      const byId = new Map(players.map((p) => [p.id, p]));
      const bestFieldable = bestFieldableLookup(request.best, request.bestKey, fatal, byId, formations, ltm, evoCards, missingIds);
      fatalPlan = planFatalSquads(players, formations, fatal, ltm, {
        evoCards, missingIds, baseKey: request.baseKey, defaults: request.defaults, bestFieldable,
      });
    } else if (request.type === 'poolTask') {
      if (!fatalPlan) throw new Error('El cálculo no se inició.');
      serveSquadTask(fatalPlan, request, (reply) => scope.postMessage(reply));
    }
  } catch (err) {
    scope.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
});
