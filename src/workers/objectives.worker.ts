import { ltmCardsForCap } from '../engine/ltm';
import { objectiveCandidate, type ObjectiveCards } from '../engine/objectiveSquads';
import type { InitObjectivesRequest, ObjectivesMessage, ObjectivesRequest } from './objectivesProtocol';

/** Minimal typing of the dedicated worker scope (the project only loads the DOM lib). */
interface WorkerScope {
  postMessage(message: ObjectivesMessage): void;
  addEventListener(type: 'message', listener: (event: MessageEvent<ObjectivesRequest>) => void): void;
}

const scope = self as unknown as WorkerScope;
let job: { init: InitObjectivesRequest; cards: ObjectiveCards } | null = null;

scope.addEventListener('message', (event) => {
  const request = event.data;
  if (request.type === 'initObjectives') {
    const byId = new Map(request.players.map((p) => [p.id, p]));
    const { ltm } = request;
    job = {
      init: request,
      cards: {
        overridesFor: (cap) => (ltm ? ltmCardsForCap(ltm.ltm, byId, ltm.ratings, cap) : []),
        additions: request.evoCards, excludeIds: request.missingIds,
      },
    };
    return;
  }
  const { id, task } = request;
  try {
    if (!job) throw new Error('El cálculo no se inició.');
    const { players, formations, fatal, targets } = job.init;
    const target = targets[task.target];
    if (!target) throw new Error('Objetivo desconocido.');
    const result = objectiveCandidate(players, formations, fatal, target, task.index, job.cards, (phase, fraction) => {
      scope.postMessage({ type: 'poolProgress', id, phase, fraction });
    });
    scope.postMessage({ type: 'poolDone', id, result });
  } catch (err) {
    scope.postMessage({ type: 'poolError', id, message: err instanceof Error ? err.message : String(err) });
  }
});
