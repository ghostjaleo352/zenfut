import { getLocale, t, tn } from '../i18n';

/**
 * The SBC solver (engine/sbcSolver.ts, engine/sbcPools.ts) writes two texts in Spanish: the pool a squad was found in
 * ("bronces, platas y oros 75-88 y 2 especiales") and why there is no solution. They are stored as they are in the
 * precomputed sbc_solutions.json, so the page reads them back here and rewrites them in the interface language. A text
 * that does not follow the known wording is shown unchanged.
 */

type Tier = 'bronze' | 'silver' | 'goldLow' | 'goldHigh';
const TIER_BY_SPANISH: Readonly<Record<string, Tier>> = { bronces: 'bronze', platas: 'silver', 'oros 75-88': 'goldLow', 'oros 89+': 'goldHigh' };

function parsePool(text: string): { tiers: Tier[]; specials: number } | null {
  const m = /^(.*?)(?: y (\d+) especial(?:es)?)?$/.exec(text);
  if (!m) return null;
  const specials = m[2] ? Number(m[2]) : 0;
  if (m[1] === 'solo oros 75-88') return { tiers: ['goldLow'], specials };
  const names = m[1].split(/, | y /);
  const tiers = names.map((n) => TIER_BY_SPANISH[n]);
  return tiers.every(Boolean) ? { tiers, specials } : null;
}

/** The pool description of a solution in the interface language. */
export function poolLabel(spanish: string): string {
  if (getLocale() === 'es') return spanish;
  const pool = parsePool(spanish);
  if (!pool) return spanish;
  const names = pool.tiers.map((tier) => t(`sbc.pool.${tier}`));
  const body = pool.tiers.length === 1 && pool.tiers[0] === 'goldLow'
    ? t('sbc.pool.onlyGoldLow')
    : names.length > 1 ? t('sbc.pool.list', { items: names.slice(0, -1).join(', '), last: names[names.length - 1] }) : names[0];
  return pool.specials > 0 ? tn('sbc.pool.specials', pool.specials, { body }) : body;
}

/** The solver's "no solution" explanation in the interface language. */
export function solverMessageLabel(spanish: string | null): string | null {
  if (spanish === null || getLocale() === 'es') return spanish;
  const few = /^Solo existen (\d+) jugadores que cumplan los requisitos obligatorios y hacen falta (\d+)\.$/.exec(spanish);
  if (few) return t('sbc.solverMessage.tooFew', { available: few[1], needed: few[2] });
  if (spanish === t('sbc.solverMessage.noCards', undefined, 'es')) return t('sbc.solverMessage.noCards');
  if (spanish === t('sbc.solverMessage.noSquad', undefined, 'es')) return t('sbc.solverMessage.noSquad');
  return spanish;
}
