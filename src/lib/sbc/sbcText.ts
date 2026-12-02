import type { Lookups, Sbc, SbcCondition } from '../../data/types';
import { BRONZE_MAX_RATING, playerName } from '../../engine/sbcConditions';
import { clubUrl, leagueUrl, nationUrl } from '../cards/assets';
import { t, tn, type TKey } from '../i18n';

/** One SBC requirement in plain words (interface language): what is counted, the target, and an optional badge image. */
export interface ConditionText { label: string; target: string; icon: string | null }

const OPS = new Set(['exactly', 'min', 'max']);
const COUNTED = new Set([
  'players', 'rating', 'chemistry', 'nations', 'leagues', 'clubs', 'colors', 'special_cards', 'icons_and_heroes',
  'same_nation', 'same_league', 'same_club', 'bronze_cards',
]);

const nameOf = (table: Lookups['nations'], id: string) => table[id]?.name ?? `#${id}`;

export function targetText(c: SbcCondition): string {
  const op = c.op ?? '';
  return `${OPS.has(op) ? t(`sbc.op.${op}` as TKey) : op} ${c.value ?? ''}`.trim();
}

export function conditionText(c: SbcCondition, lookups: Lookups): ConditionText {
  const target = targetText(c);
  const attr = c.attr ?? '';
  switch (c.type) {
    case 'nation': return { label: t('sbc.cond.nation', { name: nameOf(lookups.nations, attr) }), target, icon: nationUrl(Number(attr)) };
    case 'league': return { label: t('sbc.cond.league', { name: nameOf(lookups.leagues, attr) }), target, icon: leagueUrl(Number(attr)) };
    case 'club': return { label: t('sbc.cond.club', { name: nameOf(lookups.clubs, attr) }), target, icon: clubUrl(Number(attr)) };
    case 'color': return { label: t('sbc.cond.color', { name: lookups.rarities[attr]?.name ?? attr }), target, icon: null };
    case 'position': return { label: t('sbc.cond.position', { pos: attr }), target, icon: null };
    case 'player_rating': return { label: t('sbc.cond.rating', { rating: attr }), target, icon: null };
    case 'player': return { label: t('sbc.cond.player', { name: playerName(attr) }), target, icon: null };
    default: {
      const label = COUNTED.has(c.type) ? t(`sbc.count.${c.type}` as TKey, { max: BRONZE_MAX_RATING }) : c.type;
      return { label, target, icon: null };
    }
  }
}

/** Short summary for list rows, e.g. "Media 81 · Química 25". */
export function sbcSummary(conditions: readonly SbcCondition[]): string {
  const parts: string[] = [];
  const rating = conditions.find((c) => c.type === 'rating');
  const chem = conditions.find((c) => c.type === 'chemistry');
  if (rating) parts.push(t('sbc.summaryRating', { n: rating.value ?? '' }));
  if (chem) parts.push(t('sbc.summaryChem', { n: chem.value ?? '' }));
  return parts.join(' · ');
}

const DIFFICULTIES = new Set(['easy', 'medium', 'hard']);

/** "Normal" rather than "Media" so it is not confused with the team rating ("media"); unknown levels as they come. */
export const difficultyLabel = (difficulty: string): string =>
  (DIFFICULTIES.has(difficulty) ? t(`sbc.difficulty.${difficulty}` as TKey) : difficulty);

/** Header chips: number of cards, formation (full squads), difficulty, repeatable. */
export function sbcTags(sbc: Sbc, size: number): string[] {
  const level = sbc.difficulty && DIFFICULTIES.has(sbc.difficulty) ? difficultyLabel(sbc.difficulty).toLowerCase() : sbc.difficulty;
  return [
    tn('sbc.cards', size),
    size === 11 ? sbc.formation : null,
    sbc.difficulty ? t('sbc.difficultyTag', { level: level ?? '' }) : null,
    sbc.numAvailable > 1 ? t('sbc.repeatable', { n: sbc.numAvailable }) : null,
  ].filter((tag): tag is string => tag !== null);
}
