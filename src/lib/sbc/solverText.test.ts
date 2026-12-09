import { afterEach, describe, expect, it } from 'vitest';
import { setLocale } from '../i18n';
import { poolText } from '../../engine/sbcPools';
import { poolLabel, solverMessageLabel } from './solverText';

afterEach(() => setLocale('es', null));

describe('solver texts in the interface language', () => {
  it('keeps the solver pool text as it is in Spanish', () => {
    const text = poolText(new Set(['bronze', 'silver']), 2);
    expect(poolLabel(text)).toBe(text);
  });

  it('rewrites every pool the solver can describe in English', () => {
    setLocale('en', null);
    expect(poolLabel(poolText(new Set(['goldLow']), 0))).toBe('only golds 75-88');
    expect(poolLabel(poolText(new Set(['goldLow']), 1))).toBe('only golds 75-88 and 1 special');
    expect(poolLabel(poolText(new Set(['bronze', 'silver', 'goldLow', 'goldHigh']), 3))).toBe('bronzes, silvers, golds 75-88 and golds 89+ and 3 specials');
    expect(poolLabel(poolText(new Set(['silver']), 0))).toBe('silvers');
    expect(poolLabel('algo desconocido')).toBe('algo desconocido');
  });

  it('rewrites the no-solution messages in English and leaves unknown ones', () => {
    expect(solverMessageLabel('No hay cartas que cumplan los requisitos.')).toBe('No hay cartas que cumplan los requisitos.');
    setLocale('en', null);
    expect(solverMessageLabel('Solo existen 4 jugadores que cumplan los requisitos obligatorios y hacen falta 11.'))
      .toBe('Only 4 players meet the mandatory requirements and 11 are needed.');
    expect(solverMessageLabel('No hay cartas que cumplan los requisitos.')).toBe('No cards meet the requirements.');
    expect(solverMessageLabel(null)).toBeNull();
    expect(solverMessageLabel('otra cosa')).toBe('otra cosa');
  });
});
