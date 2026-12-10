import type { FatalData, Formation, Player } from '../data/types';
import type { LtmChoice } from '../engine/fatalSquads';
import type { ObjectiveCandidate, ObjectiveTarget, ObjectiveTask } from '../engine/objectiveSquads';
import type { PoolReply, PoolRequest } from '../engine/taskPool';

/** Starts one worker of the objectives pool: what to compute; then it answers PoolRequest tasks (one objective × one plantilla). */
export interface InitObjectivesRequest {
  type: 'initObjectives';
  players: Player[];
  formations: Formation[];
  fatal: FatalData;
  targets: ObjectiveTarget[];
  /** The user's LTM ratings; null = LTM cards as in the game. */
  ltm: LtmChoice | null;
  evoCards: Player[];
  missingIds: string[];
}

export type ObjectivesRequest = InitObjectivesRequest | PoolRequest<ObjectiveTask>;
export type ObjectivesMessage = { type: 'error'; message: string } | PoolReply<ObjectiveCandidate>;
