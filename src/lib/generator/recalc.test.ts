import { describe, expect, it } from 'vitest';
import { etaText, progressText, recalcDay, remainingMs } from './recalc';

const MIN = 60_000;

describe('time left of a recalculation', () => {
  it('extrapolates the rate of this run (resumed plantillas do not count)', () => {
    // 4 done in this run (6 - 2 resumed) in 20 min: 5 min each, 8 left = 40 min.
    expect(remainingMs({ done: 6, total: 14, startedAt: 0, startDone: 2 }, 20 * MIN)).toBe(40 * MIN);
  });

  it('is unknown until this run has finished a plantilla, and zero once all are done', () => {
    expect(remainingMs({ done: 2, total: 14, startedAt: 0, startDone: 2 }, 5 * MIN)).toBeNull();
    expect(remainingMs({ done: 3, total: 14, startedAt: null, startDone: null }, 5 * MIN)).toBeNull();
    expect(remainingMs({ done: 14, total: 14, startedAt: 0, startDone: 0 }, 5 * MIN)).toBe(0);
  });

  it('reads as approximate minutes', () => {
    expect(etaText(null)).toBe('calculando el tiempo restante…');
    expect(etaText(30_000)).toBe('menos de 1 min');
    expect(etaText(12.4 * MIN)).toBe('faltan ~12 min');
    expect(etaText(95 * MIN)).toBe('faltan ~1 h 35 min');
  });

  it('before a pace exists, names the plantilla being computed and the minutes spent (never a frozen 0%)', () => {
    expect(progressText({ done: 1, total: 14, startedAt: 0, startDone: 1 }, 3.5 * MIN)).toBe('plantilla 2 de 14 · lleva 3 min');
    expect(progressText({ done: 0, total: 14, startedAt: 0, startDone: 0 }, 20_000)).toBe('plantilla 1 de 14 · lleva 0 min');
    // With a pace or without a start time it is the usual time-left text.
    expect(progressText({ done: 6, total: 14, startedAt: 0, startDone: 2 }, 20 * MIN)).toBe('faltan ~40 min');
    expect(progressText({ done: 0, total: 14, startedAt: null, startDone: null }, MIN)).toBe('calculando el tiempo restante…');
  });

  it('names the day as dd/mm/yy', () => {
    expect(recalcDay(new Date(2026, 11, 8, 10).getTime())).toBe('08/12/26');
  });
});
