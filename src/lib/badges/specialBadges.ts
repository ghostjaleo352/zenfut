import type { SbcReward, SpecialBadge, SpecialBadgeLevel } from '../../data/types';

/** Reads data/special_badges.json defensively, in the game's order (`order`); a malformed badge is left out (never throws). */
export function asSpecialBadges(raw: unknown): SpecialBadge[] {
  const badges = (raw as { badges?: unknown } | null)?.badges;
  if (!Array.isArray(badges)) return [];
  return badges.flatMap((b, i): SpecialBadge[] => {
    if (!b || typeof b !== 'object') return [];
    const o = b as Record<string, unknown>;
    const levels = Array.isArray(o.levels) ? o.levels.flatMap(asLevel) : [];
    if (typeof o.id !== 'string' || typeof o.title !== 'string' || levels.length === 0) return [];
    return [{
      id: o.id, order: typeof o.order === 'number' ? o.order : i, title: o.title, desc: typeof o.desc === 'string' ? o.desc : '',
      mode: typeof o.mode === 'string' && o.mode ? o.mode : null, image: typeof o.image === 'string' ? o.image : '', levels,
    }];
  }).sort((a, b) => a.order - b.order);
}

function asLevel(raw: unknown): SpecialBadgeLevel[] {
  if (!raw || typeof raw !== 'object') return [];
  const o = raw as Record<string, unknown>;
  const rewards = Array.isArray(o.rewards)
    ? o.rewards.filter((r): r is SbcReward => !!r && typeof r === 'object' && typeof (r as SbcReward).type === 'string' && typeof (r as SbcReward).amount === 'number')
    : [];
  return [{ desc: typeof o.desc === 'string' ? o.desc : '', target: typeof o.target === 'number' ? o.target : 0, rewards }];
}

/** A badge text with the game's name back in place of `{game}`. */
export const withGameName = (text: string, game: string): string => text.split('{game}').join(game);
