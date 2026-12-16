import { describe, expect, it } from 'vitest';
import { hlReducer, NEW_HL_SESSION, type HlSession } from './hlSession';

const playing: HlSession = {
  ...NEW_HL_SESSION, knownId: 'k', stat: 'PAC', clues: { color: 'rare_gold', nationId: 38, pos: null, clubId: null, baseId: null }, streak: 4,
};

describe('Higher/Lower session', () => {
  it('a win with the next card known moves it onto the table, clears the round and grows the streak', () => {
    const withNext = hlReducer(playing, { type: 'next', id: 'n' });
    expect(hlReducer(withNext, { type: 'win' })).toBe(withNext); // the page animates first
    expect(hlReducer(withNext, { type: 'advance' })).toEqual({ ...NEW_HL_SESSION, knownId: 'n', streak: 5 });
  });

  it('a win without the next card asks which one it was; picking it then advancing moves on', () => {
    const asking = hlReducer(playing, { type: 'win' });
    expect(asking.askingNext).toBe(true);
    expect(hlReducer(asking, { type: 'advance' })).toBe(asking); // nothing to move yet
    const picked = hlReducer(asking, { type: 'next', id: 'n' });
    expect(hlReducer(picked, { type: 'advance' })).toEqual({ ...NEW_HL_SESSION, knownId: 'n', streak: 5 });
    expect(hlReducer(asking, { type: 'cancelAsk' }).askingNext).toBe(false);
  });

  it('a loss ends the run', () => {
    expect(hlReducer(playing, { type: 'lose' })).toEqual(NEW_HL_SESSION);
  });

  it('clues and stat change one at a time; the known card cannot also be the next one', () => {
    const s = hlReducer(hlReducer(playing, { type: 'clue', key: 'pos', value: 'LW' }), { type: 'stat', stat: 'DEF' });
    expect(s.clues).toEqual({ color: 'rare_gold', nationId: 38, pos: 'LW', clubId: null, baseId: null });
    expect(s.stat).toBe('DEF');
    const withNext = hlReducer(playing, { type: 'next', id: 'n' });
    expect(hlReducer(withNext, { type: 'known', id: 'n' }).nextId).toBeNull();
  });
});
