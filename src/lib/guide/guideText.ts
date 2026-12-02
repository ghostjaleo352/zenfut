import { COUNTER, type DuelType, type FatalCard, type MatchScore } from '../../engine/fatal';
import { MYCLUB_CLINCH, type Advice, type Outcome } from '../../engine/myClubGuide';
import { LOST_TO_SHOWN } from '../../engine/myClubSafe';
import { formatPct } from '../generator/generatorView';
import type { SessionPlay } from './guideSession';
import { t } from '../../lib/i18n';

/** Texts of the Fatal My Club guide, in the interface language. */
export const statName = (type: DuelType): string => t(`guide.statName.${type}`);
export const statShort = (type: DuelType): string => t(`stats.${type}`);
export const resultText = (outcome: Outcome): string => t(`guide.result.${outcome}`);

/** One of my cards: its name and its duel values. */
export interface CardInfo { name: string; card: FatalCard }

export const scoreText = (s: MatchScore): string => t('guide.score', { me: s.me, opp: s.opp });

export function endText(s: MatchScore): { tone: Outcome; text: string } {
  // 6 of the 10 duels decide the match; a 6-5 can only come from duel 11 (after 5-5), so it keeps the plain text.
  if (s.me >= MYCLUB_CLINCH && s.opp < MYCLUB_CLINCH - 1) return { tone: 'win', text: t('guide.clinchWin', { n: MYCLUB_CLINCH }) };
  if (s.opp >= MYCLUB_CLINCH && s.me < MYCLUB_CLINCH - 1) return { tone: 'loss', text: t('guide.clinchLoss', { n: MYCLUB_CLINCH }) };
  const score = { me: s.me, opp: s.opp };
  if (s.me > s.opp) return { tone: 'win', text: t('guide.won', score) };
  if (s.me < s.opp) return { tone: 'loss', text: t('guide.lost', score) };
  return { tone: 'draw', text: t('guide.drawn', score) };
}

/** "Elige CONTROL con Zidane (95)" on my turn, "Responde con Maldini en DEFENSA (94)" on the rival's. */
export function adviceText(phase: 'choose' | 'answer', a: Advice, info: CardInfo): string {
  const value = info.card[a.type];
  return phase === 'choose'
    ? t('guide.choose', { stat: statName(a.type), name: info.name, value })
    : t('guide.answer', { stat: statName(a.type), name: info.name, value });
}

/** Below half a percent, draws are not worth a mention. */
const MIN_DRAW = 0.005;

/** A share of simulated matches against modelled rivals, not a promise: hence "Estimación". */
export const oddsText = (a: Advice): string =>
  t('guide.odds', { win: formatPct(a.win), draw: a.draw >= MIN_DRAW ? t('guide.oddsDraw', { draw: formatPct(a.draw) }) : '' });

/**
 * What the user said about the rival card: " · Espart 96 (conocida)" for an exact card, " · ST · España" for a slot
 * and an attribute, " (España · Premier League)" for the attributes alone; nothing without a clue.
 */
export function clueText(c: { hints: readonly { label: string }[]; slot?: string; known?: { label: string } }): string {
  if (c.known) return t('guide.known', { label: c.known.label });
  const labels = c.hints.map((h) => h.label);
  if (c.slot) return ` · ${[c.slot, ...labels].join(' · ')}`;
  return labels.length ? ` (${labels.join(' · ')})` : '';
}

/**
 * What a safe answer covers: "Con Zidane ganas contra 9 de 11 posibles (pierdes contra Espart 96, X y 2 más)".
 * `label` names a candidate card by id.
 */
export function coverText(a: Advice, mineName: string, label: (id: string) => string): string | null {
  const c = a.cover;
  if (!c) return null;
  const lost = c.lostTo.slice(0, LOST_TO_SHOWN).map(label);
  const more = c.lostTo.length - lost.length;
  const list = more > 0 ? t('guide.coverAnd', { list: lost.join(', '), n: more }) : lost.join(', ');
  const draws = c.draws ? t('guide.coverDraws', { n: c.draws }) : '';
  const head = t('guide.coverHead', { name: mineName, wins: c.wins, total: c.total, draws });
  return c.lostTo.length ? t('guide.coverLost', { head, list }) : t('guide.coverNone', { head });
}

/** A line of the history; `lastCardId` is my card left for duel 11. */
export function playText(p: SessionPlay, info: (id: string) => CardInfo | undefined, lastCardId?: string): string {
  if (p.kind === 'final') {
    const last = lastCardId ? info(lastCardId) : undefined;
    return last ? t('guide.duel11Sum', { name: last.name, sum: last.card.finalSum }) : t('guide.duel11');
  }
  const mine = info(p.cardId);
  if (p.kind === 'mine') return t('guide.playMine', { stat: statShort(p.type), name: mine?.name ?? '?', value: mine?.card[p.type] ?? '?' });
  const counter = COUNTER[p.type];
  return t('guide.playRival', { stat: statShort(p.type), clue: clueText(p), counter: statShort(counter), name: mine?.name ?? '?', value: mine?.card[counter] ?? '?' });
}
