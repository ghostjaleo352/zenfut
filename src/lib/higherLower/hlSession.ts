import { NO_CLUES, type HlClues, type HlStat } from '../../engine/higherLower';

/**
 * One Higher/Lower run as the user plays it: the card on the table (known), the stat the game marked, the clues about
 * the next card and, optionally, the next card itself once the user knows it. A win moves the next card onto the table
 * (it must be known by then: the game reveals it); a loss ends the run.
 */
export interface HlSession {
  knownId: string | null;
  stat: HlStat | null;
  clues: HlClues;
  nextId: string | null;
  streak: number;
  /** The user pressed "Gané" without having set the next card: the picker asks which one it was. */
  askingNext: boolean;
}

export const NEW_HL_SESSION: HlSession = { knownId: null, stat: null, clues: NO_CLUES, nextId: null, streak: 0, askingNext: false };

export type HlAction =
  | { type: 'known'; id: string | null }
  | { type: 'stat'; stat: HlStat }
  | { type: 'clue'; key: keyof HlClues; value: HlClues[keyof HlClues] }
  | { type: 'next'; id: string | null }
  | { type: 'win' }
  | { type: 'advance' }
  | { type: 'cancelAsk' }
  | { type: 'lose' };

/** The next round: the revealed card goes on the table, the stat and the clues start empty, the streak grows. */
const advance = (s: HlSession, nextId: string): HlSession => ({ ...NEW_HL_SESSION, knownId: nextId, streak: s.streak + 1 });

export function hlReducer(s: HlSession, a: HlAction): HlSession {
  switch (a.type) {
    case 'known':
      return { ...s, knownId: a.id, nextId: a.id !== null && a.id === s.nextId ? null : s.nextId };
    case 'stat':
      return { ...s, stat: a.stat };
    case 'clue':
      return { ...s, clues: { ...s.clues, [a.key]: a.value } };
    case 'next':
      return { ...s, nextId: a.id };
    case 'win':
      // Without the next card the page asks which one it was; with it, the page animates and then sends 'advance'.
      return s.nextId ? s : { ...s, askingNext: true };
    case 'advance':
      return s.nextId ? advance(s, s.nextId) : s;
    case 'cancelAsk':
      return { ...s, askingNext: false };
    case 'lose':
      return NEW_HL_SESSION;
  }
}

/* ---- the run in progress, kept while the app is open: switching to another section and back finds it as it was ---- */

let stored: HlSession = NEW_HL_SESSION;
const sessionListeners = new Set<() => void>();

export const readHlSession = (): HlSession => stored;

export function dispatchHl(a: HlAction): void {
  const next = hlReducer(stored, a);
  if (next === stored) return;
  stored = next;
  sessionListeners.forEach((l) => l());
}

export function subscribeHl(listener: () => void): () => void {
  sessionListeners.add(listener);
  return () => { sessionListeners.delete(listener); };
}
