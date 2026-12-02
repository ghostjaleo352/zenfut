import { getLocale } from '../../lib/i18n';
/**
 * "263.400" / "263,400": the language's thousands separator even for 4-digit numbers, so the points table lines up
 * ("2.200", not "2200").
 */
export function formatPoints(points: number): string {
  const sign = points < 0 ? '−' : '';
  const separator = getLocale() === 'es' ? '.' : ',';
  return sign + String(Math.abs(Math.round(points))).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}
