import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { DataBundle } from '../../data/types';
import { bestSquadsKey, chooseBest, type BestShown } from '../../engine/bestFile';
import { IS_WEB } from '../../lib/platform/platform';
import { baseKeyOf } from './fatalSquadsService';
import { useBestCandidates } from './useBestCandidates';

/**
 * The Best squads of the data in use, tracked once for the whole app (App.tsx): the Best tab shows them and the Fatal
 * squads wait for the complete set (they start from it). Only complete sets are ever shown (see bestFile.chooseBest).
 */

let current: BestShown | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Key of the Best squads of these data. */
export const bestKeyFor = (data: DataBundle): string => bestSquadsKey(baseKeyOf(data), data.evos, data.ltm);

/** App only: follows the shipped file and the update folder / cloud, and shares the result with useBestShown. */
export function useBestTracker(data: DataBundle | null): BestShown | null {
  const key = useMemo(() => (data ? bestKeyFor(data) : ''), [data]);
  const shippedReady = useMemo(() => !!data && (data.fatalBest as { key?: unknown } | null)?.key === key, [data, key]);
  const candidates = useBestCandidates(key, !!data && !shippedReady);
  const shown = useMemo(
    () => (data ? chooseBest(data.fatalBest, candidates, key, data.fatal, data.byId, data.formations) : null),
    [data, candidates, key],
  );
  useEffect(() => {
    current = shown;
    listeners.forEach((l) => l());
  }, [shown]);
  return shown;
}

/** What the Best tab shows (null until the app has data). */
export function useBestShown(): BestShown | null {
  return useSyncExternalStore(subscribe, () => current);
}

/**
 * True while the Fatal squads must wait for the Best set: it is not complete yet and somebody will compute it (the
 * desktop main process always does; on the phone, only while the PC says it is computing).
 */
export const bestPendingOf = (shown: BestShown | null): boolean =>
  !!shown && shown.status !== 'ready' && (!IS_WEB || shown.progress?.computing === true);
