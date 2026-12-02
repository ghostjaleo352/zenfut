import type { EvoCondition, EvoRequirement, Lookups, Player } from '../../data/types';
import { parseRange } from '../../engine/evolutions';
import { t, type TKey } from '../i18n';

/**
 * Texts for evolutions in the interface language, following the game's own wording [g5/q.onBindViewHolder]:
 * "Pack a X. You can use any packs.", "Draft a X. You must complete the Draft.",
 * "Score a goal / Provide an assist / Make a tackle in a Draft Cup match with a X",
 * "Keep a clean sheet in a Draft Cup match with min N X in your starting 11.",
 * "Win a Fatal duel with a X", "Use a X in any SBC. You must complete the SBC."
 */
const POSITION_GROUPS = new Set(['defenders', 'midfielders', 'attackers']);
/** Rarity groups inside a sentence ("una carta de oro") and as a requirement value ("Oro (normal o raro)"). */
const COLOR_GROUPS = new Set(['all_gold', 'all_silver', 'all_bronze', 'all_special', 'all_ucl']);
const RANGE_TYPES: ReadonlySet<string> = new Set(['rating', 'PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY', 'attack', 'control', 'defense']);
/** Range requirements named by the app (the FC ones keep the game's abbreviation). */
const NAMED_STATS = new Set(['rating', 'attack', 'control', 'defense']);

const nameIn = (table: Lookups['nations'], id: string) => table[id]?.name ?? `#${id}`;
const rarityName = (lookups: Lookups, color: string) =>
  (COLOR_GROUPS.has(color) ? t(`evos.subject.colorGroups.${color}` as TKey) : lookups.rarities[color]?.name ?? color);

function rangeText(value: string): string {
  const [lo, hi] = parseRange(value);
  if (hi >= 99) return t('evos.req.orMore', { n: lo });
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
}

/** Requirement as "label: value", e.g. "Nación: Germany", "Media: 70–82", "Posición principal: defensa". */
export function requirementText(req: EvoRequirement, lookups: Lookups): { label: string; value: string } {
  const v = req.value;
  switch (req.type) {
    case 'nation': return { label: t('evos.req.nation'), value: nameIn(lookups.nations, v) };
    case 'league': return { label: t('evos.req.league'), value: nameIn(lookups.leagues, v) };
    case 'club': return { label: t('evos.req.club'), value: nameIn(lookups.clubs, v) };
    case 'position': return { label: t('evos.req.position'), value: POSITION_GROUPS.has(v) ? t(`evos.req.positions.${v}` as TKey) : v };
    case 'color': {
      const group = v === 'rare_silver' ? 'all_silver' : v;
      return { label: t('evos.req.color'), value: COLOR_GROUPS.has(group) ? t(`evos.req.colors.${group}` as TKey) : rarityName(lookups, v) };
    }
    default:
      if (RANGE_TYPES.has(req.type)) {
        const label = NAMED_STATS.has(req.type) ? t(`evos.req.${req.type}` as TKey) : req.type;
        return { label, value: rangeText(v) };
      }
      return { label: t('evos.req.unknown', { type: req.type }), value: v };
  }
}

/**
 * The card a condition talks about with its noun ("una carta de Germany", "carta(s) del Real Madrid"…); "?" = the
 * evolving card's own value. `plural` gives the "carta(s)" form of the clean-sheet condition.
 */
export function conditionSubject(c: EvoCondition, lookups: Lookups, card: Player | null, plural = false): string {
  const own = c.attr === '?';
  const attr = c.attr ?? '';
  const noun = t(plural ? 'evos.subject.cards' : 'evos.subject.aCard');
  const say = (key: string, params: Record<string, string> = {}) => t(`evos.subject.${key}` as TKey, { card: noun, ...params });
  switch (c.type) {
    case 'nation':
      if (!own) return say('nation', { name: nameIn(lookups.nations, attr) });
      return card ? say('nationOwn', { name: nameIn(lookups.nations, String(card.nationId)) }) : say('nationSame');
    case 'league':
      if (!own) return say('league', { name: nameIn(lookups.leagues, attr) });
      return card ? say('leagueOwn', { name: nameIn(lookups.leagues, String(card.leagueId)) }) : say('leagueSame');
    case 'club':
      if (!own) return say('club', { name: nameIn(lookups.clubs, attr) });
      return card ? say('clubOwn', { name: nameIn(lookups.clubs, String(card.clubId)) }) : say('clubSame');
    case 'position':
      if (!own) return say('position', { pos: attr });
      return card ? say('positionOwn', { pos: card.pos }) : say('positionSame');
    case 'color':
      if (!own) return say('color', { name: rarityName(lookups, attr) });
      return card ? say('colorOwn', { name: rarityName(lookups, card.color) }) : say('colorSame');
    case 'player':
      if (!own) return say('player', { name: attr.split(',')[0] });
      return card ? say('playerOwn', { name: card.name }) : say('playerSame');
    default: return say('other', { attr });
  }
}

export interface EvoModeInfo { readonly label: string; icon: string }
const mode = (key: string, icon: string): EvoModeInfo => ({ icon, get label() { return t(`evos.modes.${key}` as TKey); } });
export const MODE_OF: Readonly<Record<string, EvoModeInfo>> = {
  pack: mode('pack', 'evos_mode_pack'),
  draft: mode('draft', 'evos_mode_draft'),
  draftGoal: mode('draftGoal', 'evos_mode_draft'),
  draftAssist: mode('draftAssist', 'evos_mode_draft'),
  draftTackle: mode('draftTackle', 'evos_mode_draft'),
  draftCleanSheet: mode('draftCleanSheet', 'evos_mode_draft'),
  fatalDuel: mode('fatalDuel', 'evos_mode_fatal'),
  sbc: mode('sbc', 'evos_mode_sbc'),
};

const EARN = new Set(['pack', 'draft', 'draftGoal', 'draftAssist', 'draftTackle', 'fatalDuel', 'sbc']);

/** How to earn the condition's points, in the interface language. */
export function conditionText(c: EvoCondition, lookups: Lookups, card: Player | null): string {
  if (c.category === 'draftCleanSheet') {
    return t('evos.earn.draftCleanSheet', { n: c.value ?? 1, x: conditionSubject(c, lookups, card, true) });
  }
  const x = conditionSubject(c, lookups, card);
  if (EARN.has(c.category)) return t(`evos.earn.${c.category}` as TKey, { x });
  return t('evos.earn.other', { category: c.category, x });
}
