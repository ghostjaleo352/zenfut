import { useCallback, useSyncExternalStore } from 'react';
import { restoreUserValue, saveUserValue, subscribeUserValue } from '../storage/userData';
import { MAX_MISSING_CARDS } from '../sync/syncDoc';
import { BRAND } from '../../brand';
import { browserStorage, readStored, writeStoredJson, type StorageLike } from '../storage/browserStorage';

/** Card ids the user does NOT own: the generator, the Fatal squads, replacements and packs never use them (SBCs still do). */
export type MissingIds = readonly string[];
export type { StorageLike } from '../storage/browserStorage';

/** Where the missing cards are kept as a secondary copy (per-device browser storage of the app window). */
export const MISSING_CARDS_KEY = `${BRAND.storagePrefix}.missingCards`;

const NONE: MissingIds = [];
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Unique, sorted, non-empty string ids (a new list), at most MAX_MISSING_CARDS. */
export function normalizeMissing(ids: readonly unknown[]): MissingIds {
  const unique = new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64));
  return [...unique].sort(byText).slice(0, MAX_MISSING_CARDS);
}

/** Saved text → sorted unique ids; anything malformed counts as nothing saved (bad entries are dropped). */
export function parseStoredMissing(raw: string | null): MissingIds {
  if (!raw) return NONE;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizeMissing(parsed) : NONE;
  } catch {
    return NONE;
  }
}

/** The list plus `ids` (the same list when nothing is new). Beyond the cap the extra ids are ignored. */
export function withMissing(list: MissingIds, ids: readonly string[]): MissingIds {
  const have = new Set(list);
  if (ids.every((id) => have.has(id) || id.length === 0)) return list;
  const next = normalizeMissing([...list, ...ids]);
  return next.length === list.length ? list : next;
}

/** The list without `ids` (the same list when none was there). */
export function withoutMissing(list: MissingIds, ids: readonly string[]): MissingIds {
  const drop = new Set(ids);
  return list.some((id) => drop.has(id)) ? list.filter((id) => !drop.has(id)) : list;
}

/** Marks the card when it is not marked, unmarks it when it is. */
export const toggleMissing = (list: MissingIds, id: string): MissingIds =>
  (list.includes(id) ? withoutMissing(list, [id]) : withMissing(list, [id]));

export function readStoredMissing(storage: StorageLike | null): MissingIds {
  return readStored(storage, MISSING_CARDS_KEY, parseStoredMissing, NONE); // storage blocked: start with none
}

/** False when nothing could be saved (no storage, blocked or full); the list still works for this session. */
export function writeStoredMissing(storage: StorageLike | null, ids: MissingIds): boolean {
  return writeStoredJson(storage, MISSING_CARDS_KEY, ids);
}

/* ---- app-wide store: the pitch, the missing-cards tab and the squads service all read the same list ---- */

let current: MissingIds | null = null;
const listeners = new Set<() => void>();
let remoteHooked = false;

function publish(next: MissingIds): void {
  current = next;
  listeners.forEach((l) => l());
}

function read(): MissingIds {
  if (current === null) {
    current = restoreUserValue('missingCards', parseStoredMissing, () => readStoredMissing(browserStorage()));
    if (!remoteHooked) {
      remoteHooked = true;
      // Lists that arrive from the cloud sync (already stored by userData) show up live.
      subscribeUserValue('missingCards', (raw) => publish(parseStoredMissing(JSON.stringify(raw))));
    }
  }
  return current;
}

function update(next: MissingIds): void {
  if (next === read()) return;
  publish(next);
  saveUserValue('missingCards', next);
  writeStoredMissing(browserStorage(), next);
}

/* ---- unsaved edits of the "Cartas faltantes" tab: kept in memory (they survive switching tabs, not closing the app)
   until "Guardar" applies them, so the Fatal squads are recomputed once, not after every card (user, 24-12-2026) ---- */

let draft: MissingIds | null = null;

const sameList = (a: MissingIds, b: MissingIds): boolean => a.length === b.length && a.every((id, i) => id === b[i]);

/** The list the tab shows: the unsaved edits, else the saved list. */
const readDraft = (): MissingIds => draft ?? read();

function setDraft(next: MissingIds): void {
  const saved = read();
  const value = sameList(next, saved) ? null : next;
  if (value === draft) return;
  draft = value;
  listeners.forEach((l) => l());
}

/** Applies the unsaved edits (nothing when there are none). */
export function saveMissingDraft(): void {
  if (draft === null) return;
  const next = draft;
  draft = null;
  if (sameList(next, read())) listeners.forEach((l) => l());
  else update(next);
}

/** Drops the unsaved edits (tests; the app keeps them until saved or closed). */
export function discardMissingDraft(): void {
  setDraft(read());
}

export const addMissing = (ids: readonly string[]): void => update(withMissing(read(), ids));
export const removeMissing = (ids: readonly string[]): void => update(withoutMissing(read(), ids));
export const clearMissing = (): void => update(NONE);

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export interface MissingCards {
  ids: MissingIds;
  set: ReadonlySet<string>;
  add: (ids: readonly string[]) => void;
  remove: (ids: readonly string[]) => void;
  toggle: (id: string) => void;
  clear: () => void;
}

const setMemo = new WeakMap<MissingIds, ReadonlySet<string>>();
const toSet = (ids: MissingIds): ReadonlySet<string> => {
  const known = setMemo.get(ids);
  if (known) return known;
  const made = new Set(ids);
  setMemo.set(ids, made);
  return made;
};

/** The user's missing cards, shared by the whole app and restored on the next start. `set` is stable while `ids` is. */
export function useMissingCards(): MissingCards {
  const ids = useSyncExternalStore(subscribe, read);
  const toggle = useCallback((id: string) => {
    if (draft !== null) setDraft(toggleMissing(draft, id)); // a card marked on the pitch also counts in the tab's edits
    update(toggleMissing(read(), id));
  }, []);
  return { ids, set: toSet(ids), add: addMissing, remove: removeMissing, toggle, clear: clearMissing };
}

export interface MissingDraft extends MissingCards {
  /** True while there are edits not saved yet. */
  dirty: boolean;
  save: () => void;
}

export const draftAdd = (ids: readonly string[]): void => setDraft(withMissing(readDraft(), ids));
export const draftRemove = (ids: readonly string[]): void => setDraft(withoutMissing(readDraft(), ids));
/** What the tab shows now: its list and whether it has unsaved edits. */
export const missingDraftState = (): { ids: MissingIds; dirty: boolean; saved: MissingIds } => ({ ids: readDraft(), dirty: draft !== null, saved: read() });
const draftClear = (): void => setDraft(NONE);
const draftToggle = (id: string): void => setDraft(toggleMissing(readDraft(), id));

/** The "Cartas faltantes" tab: edits the list without applying it until save(). */
export function useMissingDraft(): MissingDraft {
  const ids = useSyncExternalStore(subscribe, readDraft);
  return {
    ids, set: toSet(ids), add: draftAdd, remove: draftRemove, toggle: draftToggle, clear: draftClear,
    dirty: draft !== null, save: saveMissingDraft,
  };
}
