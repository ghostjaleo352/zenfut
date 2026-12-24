import type { Lookups, Player, RewardInfo, SbcReward } from '../../data/types';
import { formatNumber, t, tn, type TKey } from '../../lib/i18n';

/** A reward ready to render: official name, description in the interface language, image key and the cards it gives. */
export interface RewardView {
  title: string;
  detail: string;
  amount: string | null;
  img: string | null;
  cards: Player[];
  /** Card background to show when the reward is "any new card of this type" (no fixed card). */
  cardBg: string | null;
}

/** Packs and picks the app describes itself (its own versions of the game's descriptions, W5/e.a, W5/g.<init>). */
const FIXED = new Set([
  'free', 'bronze', 'silver', 'gold', 'rare', '80+', 'gold_super', 'totw', 'special', 'op_special', 'double_special',
  'triple_special', 'rainbow', 'random', 'pp_bad_1', 'pp_good_1', 'pp_best_1', 'pp_icon', 'pp_totw', 'pp_new_special',
  'pp_special', 'pp_mega',
]);
const fixedText = (type: string): string | null => (FIXED.has(type) ? t(`rewards.packs.${type}` as TKey) : null);

/** Reward types the app names itself because the game's catalog does not list them (points granted by objectives). */
export const APP_NAMED_REWARDS: ReadonlySet<string> = new Set(['ltm_points']);

const leadingNumber = (text: string) => /^(\d+)/.exec(text)?.[1] ?? '';

/**
 * Packs the game builds from a card type, named by the game as "<n>% <type> Pack" (D8/b.m: inc_<type>_10 =
 * "10% <Type> Pack", guar_best_xi_nominee_100 = "100% Best XI Nominee Pack"). New ones arrive from the server
 * (e.g. inc_world_potm_nominee_5) without being in the APK catalog, so the name is built the same way.
 */
export const CHANCE_PACK_RX = /^(inc|guar)_([a-z0-9_]+)_(\d+)$/;

function chancePack(type: string, lookups: Lookups): Pick<RewardView, 'title' | 'detail' | 'cardBg'> | null {
  const m = CHANCE_PACK_RX.exec(type);
  if (!m) return null;
  const [, kind, color, pct] = m;
  const name = lookups.rarities[color]?.name ?? color.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const sure = kind === 'guar' || pct === '100';
  return {
    title: `${pct}% ${name} Pack`,
    detail: sure ? t('rewards.chanceSure', { name }) : t('rewards.chance', { pct, name }),
    cardBg: color,
  };
}

function patternDetail(type: string, official: string): string | null {
  let m = /^(\d+)_special$/.exec(type);
  if (m) return t('rewards.specialMin', { rating: m[1] });
  m = /^random_special_(\d+)$/.exec(type);
  if (m) return tn('rewards.randomSpecial', Number(m[1]));
  m = /^(future_icon|toty)_(\d+)$/.exec(type);
  if (m) return t(m[1] === 'toty' ? 'rewards.chanceToty' : 'rewards.chanceFutureIcon', { pct: m[2] });
  m = /^pp_new_(\d+)_(\d+)$/.exec(type);
  if (m) return t('rewards.ppNew', { count: leadingNumber(official), min: m[1], max: m[2] });
  m = /^pp_special_(\d+)_(\d+)$/.exec(type);
  if (m) return t('rewards.ppSpecial', { count: leadingNumber(official), min: m[1], max: m[2] });
  m = /^token_(\d+)$/.exec(type);
  if (m) return m[1] === '110' ? t('rewards.tokenAny') : t('rewards.token', { rating: m[1] });
  return null;
}

function cardReward(r: SbcReward, lookups: Lookups, byId: ReadonlyMap<string, Player>): RewardView {
  const cards = (r.ids ?? []).map((id) => byId.get(id)).filter((p): p is Player => p !== undefined);
  const rarity = r.color ? lookups.rarities[r.color]?.name ?? r.color : null;
  const range = r.max ? t('rewards.range', { min: r.min ?? '', max: r.max }) : '';
  if (cards.length) {
    const first = cards[0];
    const kind = lookups.rarities[first.color]?.name ?? first.color;
    return { title: `${first.name} ${first.rating}`, detail: t('rewards.groupCard', { kind }), amount: null, img: null, cards, cardBg: null };
  }
  return {
    title: rarity ? t('rewards.newCardOf', { kind: rarity }) : t('rewards.newCard'), detail: t('rewards.newCardDetail', { range }),
    amount: null, img: null, cards: [], cardBg: r.color ?? null,
  };
}

/**
 * Market tokens (token_<n>): pick a card. The game's catalog does not list them, so the app names them itself and
 * shows their art (market_token_<n>_small): up to 99 = a card up to that rating, 100 = an Icon, 110 = any card.
 */
function tokenReward(type: string, amount: number): RewardView | null {
  const m = /^token_(\d+)$/.exec(type);
  if (!m) return null;
  const n = Number(m[1]);
  const [title, detail] = n === 110 ? [t('rewards.tokenAnyTitle'), t('rewards.tokenAny')]
    : n === 100 ? [t('rewards.tokenIconTitle'), t('rewards.tokenIcon')]
      : n <= 99 ? [t('rewards.tokenTitle', { rating: n }), t('rewards.token', { rating: n })]
        : [t('rewards.tokenSpecialTitle'), t('rewards.tokenSpecial')];
  return { title, detail, amount: amount > 1 ? `×${amount}` : null, img: `market_token_${n}_small`, cards: [], cardBg: null };
}

export function rewardView(
  r: SbcReward, catalog: Readonly<Record<string, RewardInfo>>, lookups: Lookups, byId: ReadonlyMap<string, Player>,
): RewardView {
  if (r.type === 'card') return cardReward(r, lookups, byId);
  const info = catalog[r.type];
  if (APP_NAMED_REWARDS.has(r.type)) {
    return { title: t('rewards.ltmPoints', { n: formatNumber(r.amount) }), detail: t('rewards.ltmPointsDetail'), amount: null, img: null, cards: [], cardBg: null };
  }
  if (r.type === 'coins') return { title: t('rewards.coins', { n: formatNumber(r.amount) }), detail: '', amount: null, img: info?.img ?? null, cards: [], cardBg: null };
  const token = info ? null : tokenReward(r.type, r.amount);
  if (token) return token;
  const official = info?.desc ?? '';
  const chance = info ? null : chancePack(r.type, lookups);
  if (chance) return { ...chance, amount: r.amount > 1 ? `×${r.amount}` : null, img: null, cards: [] };
  return {
    title: info?.name ?? r.type,
    detail: fixedText(r.type) ?? patternDetail(r.type, official) ?? official,
    amount: r.amount > 1 ? `×${r.amount}` : null,
    img: info?.img ?? null,
    cards: [],
    cardBg: null,
  };
}
