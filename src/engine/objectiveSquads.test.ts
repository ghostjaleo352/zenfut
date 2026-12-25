import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rowsToPlayers } from '../data/store';
import type { FatalData, Formation, ObjectiveGroup, Player } from '../data/types';
import {
  COUNT_WEIGHT, MAX_RATING_GAP, MIN_OBJECTIVE_CARDS, matchesCondition, wantedCount, objectiveCandidate, objectiveFormations, objectiveMode, objectiveSquadsKey, objectiveTargets,
  objectiveTasks, pickCandidate, requiredCount, steerBonus, type ObjectiveCards, type ObjectiveTarget,
} from './objectiveSquads';

const dataDir = resolve(__dirname, '../../data');
const read = (f: string) => JSON.parse(readFileSync(resolve(dataDir, f), 'utf-8'));
const raw = read('players.json');
const players: Player[] = rowsToPlayers(raw.cols, raw.rows);
const formations: Formation[] = read('formations.json');
const fatal: FatalData = read('fatal.json');
const noCards: ObjectiveCards = { overridesFor: () => [], additions: [], excludeIds: [] };

const task = (id: number, category: string, condition: ObjectiveGroup['tasks'][number]['condition']) => ({
  id, category, needed: 5, secondary: 0, required: false, condition, draftConditions: [], packConditions: [], rewards: [],
});

describe('objective targets', () => {
  it('keeps only Fatal Sim and Fatal My Club objectives (Fatal Draft is a different mode)', () => {
    expect(objectiveMode('fatalMyClubWins')).toBe('myclub');
    expect(objectiveMode('fatalMyClubDuels')).toBe('myclub');
    expect(objectiveMode('fatalSimDuels')).toBe('sim');
    expect(objectiveMode('fatalDraftDuels')).toBeNull();
    expect(objectiveMode('draft')).toBeNull();
    const group = {
      id: 'g', name: 'G', color: 'x', categoryName: 'X', needed: 1, updatedAt: null, rewards: [],
      tasks: [task(1, 'fatalDraftDuels', null), task(2, 'fatalMyClubDuels', { type: 'club', op: 'min', attr: '32', value: 1 }), task(3, 'pack', null)],
    } as ObjectiveGroup;
    expect(objectiveTargets([group]).map((t) => t.taskId)).toEqual([2]);
  });
});

describe('objective conditions', () => {
  const card = players[0];

  it('matches a card by club, league, nation, colour and position', () => {
    expect(matchesCondition(card, { type: 'club', attr: String(card.clubId) })).toBe(true);
    expect(matchesCondition(card, { type: 'league', attr: String(card.leagueId) })).toBe(true);
    expect(matchesCondition(card, { type: 'nation', attr: String(card.nationId) })).toBe(true);
    expect(matchesCondition(card, { type: 'color', attr: card.color })).toBe(true);
    expect(matchesCondition(card, { type: 'position', attr: card.pos })).toBe(true);
    expect(matchesCondition(card, { type: 'club', attr: '-1' })).toBe(false);
    expect(matchesCondition(card, null)).toBe(false);
  });

  it('asks for at least N cards of a "min N" condition and for none otherwise', () => {
    expect(requiredCount({ type: 'nation', op: 'min', attr: '45', value: 6 })).toBe(6);
    expect(requiredCount({ type: 'club', op: 'min', attr: '241', value: 1 })).toBe(1);
    expect(requiredCount({ type: 'position', op: 'min', attr: 'CAM', value: 1 })).toBe(1);
    expect(requiredCount({ type: 'chemistry', op: 'min', value: 30 })).toBe(0);
    expect(requiredCount(null)).toBe(0);
  });

  it('steers the search with a bonus on the objective cards, never for a position', () => {
    expect(steerBonus({ type: 'club', op: 'min', attr: '32', value: 1 })).toMatchObject({ kind: 'club', id: 32 });
    expect(steerBonus({ type: 'color', op: 'min', attr: 'world_potm_nominee', value: 1 })).toMatchObject({ kind: 'color', id: 'world_potm_nominee' });
    expect(steerBonus({ type: 'position', op: 'min', attr: 'CAM', value: 1 })).toBeNull();
  });

  it('plays a position objective only on the formations with the most slots of it', () => {
    const cam = objectiveFormations(formations, { type: 'position', op: 'min', attr: 'CAM', value: 1 });
    const most = Math.max(...formations.map((f) => f.slots.filter((s) => s === 'CAM').length));
    expect(cam.length).toBeGreaterThan(0);
    expect(cam.every((f) => f.slots.filter((s) => s === 'CAM').length === most)).toBe(true);
    expect(objectiveFormations(formations, { type: 'club', attr: '32' })).toHaveLength(formations.length);
  });
});

describe('choosing the plantilla', () => {
  it('keeps the best doable plantilla, the lower one on a tie', () => {
    const entry = { formation: 'x', ids: ['a'], rating: 80, chemistry: 33, stats: null, formationsTried: 1, message: null };
    expect(pickCandidate([
      { index: 0, entry: null, count: 0, score: Number.NEGATIVE_INFINITY },
      { index: 1, entry, count: 3, score: 0.7 },
      { index: 2, entry, count: 1, score: 0.7 + COUNT_WEIGHT },
      { index: 3, entry, count: 1, score: 0.7 + COUNT_WEIGHT },
    ])?.index).toBe(2);
    expect(pickCandidate([{ index: 0, entry: null, count: 0, score: Number.NEGATIVE_INFINITY }])).toBeNull();
  });

  it('prefers a plantilla holding the wanted objective cards over one that wins more with fewer', () => {
    const entry = { formation: 'x', ids: ['a'], rating: 80, chemistry: 33, stats: null, formationsTried: 1, message: null };
    expect(pickCandidate([
      { index: 0, entry, count: 1, score: 0.9, full: false },
      { index: 1, entry, count: 4, score: 0.6, full: true },
    ])?.index).toBe(1);
  });

  it('a card-kind objective wants at least 3 of its cards (or more when the objective asks), a position only what it asks', () => {
    expect(wantedCount({ type: 'club', op: 'min', attr: '1', value: 1 })).toBe(MIN_OBJECTIVE_CARDS);
    expect(wantedCount({ type: 'league', op: 'min', attr: '1', value: 5 })).toBe(5);
    expect(wantedCount({ type: 'position', op: 'min', attr: 'CAM', value: 1 })).toBe(1);
    expect(wantedCount(null)).toBe(0);
  });

  it('changes the key when the objectives or the cards change', () => {
    const a: ObjectiveTarget = { groupId: 'g', taskId: 1, mode: 'myclub', category: 'fatalMyClubDuels', condition: null };
    expect(objectiveSquadsKey('k', [a])).toBe(objectiveSquadsKey('k', [a]));
    expect(objectiveSquadsKey('k', [a])).not.toBe(objectiveSquadsKey('k2', [a]));
    expect(objectiveSquadsKey('k', [a])).not.toBe(objectiveSquadsKey('k', [{ ...a, taskId: 2 }]));
    expect(objectiveTasks([a], fatal)).toHaveLength(fatal.myclub.plantillas.length);
  });
});

describe('an objective squad', () => {
  const club = 241; // a club with many cards under 84

  it('fills a club objective with that club\'s cards and never fewer than asked', () => {
    const target: ObjectiveTarget = { groupId: 'g', taskId: 1, mode: 'myclub', category: 'fatalMyClubWins', condition: { type: 'club', op: 'min', attr: String(club), value: 2 } };
    const index = fatal.myclub.plantillas.findIndex((p) => p.cap >= 84);
    const result = objectiveCandidate(players, formations, fatal, target, index, noCards);
    expect(result.entry).not.toBeNull();
    expect(result.count).toBeGreaterThanOrEqual(MIN_OBJECTIVE_CARDS);
    expect(result.full).toBe(true);
    expect(result.entry!.ids).toHaveLength(11);
    // No dead weight: every card of the club in the squad is within MAX_RATING_GAP of the cap.
    const byId = new Map(players.map((p) => [p.id, p]));
    const cap = fatal.myclub.plantillas[index].cap;
    const mine = result.entry!.ids.map((id) => byId.get(id)!).filter((p) => p.clubId === club);
    expect(mine.every((p) => p.rating >= cap - MAX_RATING_GAP)).toBe(true);
  }, 300_000);

  it('rules out a plantilla where the user has too few objective cards', () => {
    const target: ObjectiveTarget = { groupId: 'g', taskId: 1, mode: 'myclub', category: 'fatalMyClubWins', condition: { type: 'club', op: 'min', attr: '-5', value: 1 } };
    expect(objectiveCandidate(players, formations, fatal, target, 0, noCards).entry).toBeNull();
  });
});
