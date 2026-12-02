import { memo, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { Card } from '../../components/Card';
import { StatsPanel } from '../../components/StatsPanel';
import type { CardStyle, LtmCard, Player } from '../../data/types';
import { LTM_FC_STATS, ltmCardAt, upgradeCost } from '../../engine/ltm';
import { prefersReducedMotion } from '../../lib/cards/assets';
import { statRows, type StatRow } from '../../lib/evo/evoView';
import { formatPoints } from '../../lib/cards/ltmView';
import { useT } from '../../lib/i18n/useT';

const CARD_WIDTH = 184;
const FC_KEYS: ReadonlySet<string> = new Set(LTM_FC_STATS);

interface Props {
  card: LtmCard;
  /** The original game card (start rating). */
  base: Player;
  rating: number;
  costToNext: Readonly<Record<string, number>>;
  style: CardStyle | undefined;
  onRating: (cardId: string, rating: number) => void;
  /** Opens the player sheet of the card as shown (at the current rating). */
  onOpen: (card: Player) => void;
}

/** Stat values at the current rating, with the change over the original card. */
function StatGroup({ title, rows }: { title: string; rows: readonly StatRow[] }) {
  return (
    <div className="ltm-stat-group">
      <h3 className="ltm-stat-title">{title}</h3>
      <ul className="ltm-stats">
        {rows.map((s) => {
          const change = s.after - s.before;
          const tone = change > 0 ? ' up' : change < 0 ? ' down' : '';
          return (
            <li key={s.key}>
              <span className="ltm-stat-label">{s.label}</span>
              <b>{s.after}</b>
              <span className={`ltm-gain${tone}`}>{change > 0 ? `+${change}` : change < 0 ? `−${-change}` : '—'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A button that stays focusable at the limit (aria-disabled), so keyboard users keep their place. */
function StepButton({ off, label, className, onPress, children }: {
  off: boolean; label?: string; className: string; onPress: () => void; children: ReactNode;
}) {
  return (
    <button type="button" className={className} aria-label={label} aria-disabled={off} onClick={() => { if (!off) onPress(); }}>
      {children}
    </button>
  );
}

const points = (n: number | null) => (n === null ? '—' : formatPoints(n));

/** One LTM card with −/+ on its rating: card, 9 stats and points update live. */
export const LtmCardPanel = memo(function LtmCardPanel({ card, base, rating, costToNext, style, onRating, onOpen }: Props) {
  const t = useT();
  const artRef = useRef<HTMLDivElement>(null);
  const current = useMemo(() => ltmCardAt(base, card, rating), [base, card, rating]);
  const stats = statRows(base, current).filter((s) => s.key !== 'rating');
  const spent = upgradeCost(costToNext, card.startRating, rating);
  const total = upgradeCost(costToNext, card.startRating, card.maxRating);
  const left = upgradeCost(costToNext, rating, card.maxRating);
  const atStart = rating <= card.startRating;
  const atMax = rating >= card.maxRating;
  const next = atMax ? null : upgradeCost(costToNext, rating, rating + 1);
  const titleId = `ltm-title-${card.id}`;
  const set = (r: number) => onRating(card.id, r);

  useLayoutEffect(() => {
    const el = artRef.current;
    if (!el || prefersReducedMotion()) return undefined;
    const tween = gsap.fromTo(el, { scale: 0.96, autoAlpha: 0.7 }, { scale: 1, autoAlpha: 1, duration: 0.26, ease: 'power2.out', clearProps: 'all' });
    return () => { tween.kill(); };
  }, [rating]);

  return (
    <article className="ltm-card panel" aria-labelledby={titleId} style={style?.accent ? ({ '--rim-c': style.accent } as CSSProperties) : undefined}>
      <header className="ltm-card-head">
        <h2 id={titleId} className="gen-h2">{card.name}</h2>
        <span className="ltm-range">{t('ltm.range', { pos: card.position, start: card.startRating, max: card.maxRating })}</span>
      </header>

      <div ref={artRef} className="ltm-art">
        <Card player={current} style={style} width={CARD_WIDTH} onClick={onOpen} />
      </div>

      <StatsPanel player={current} />

      <div className="ltm-stepper" role="group" aria-label={t('ltm.ratingOf', { name: card.name })}>
        <StepButton className="ltm-jump" off={atStart} label={t('ltm.baseLabel', { name: card.name })} onPress={() => set(card.startRating)}>{t('ltm.base')}</StepButton>
        <StepButton className="ltm-step" off={atStart} label={t('ltm.down', { name: card.name })} onPress={() => set(rating - 1)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5h6" /></svg>
        </StepButton>
        <output className="ltm-ovr">
          <span className="sr-only">{t('ltm.current', { name: card.name })}</span>
          <b>{rating}</b>
          <span aria-hidden="true">{t('ltm.rating')}</span>
        </output>
        <StepButton className="ltm-step" off={atMax} label={t('ltm.up', { name: card.name })} onPress={() => set(rating + 1)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5h6M5 2v6" /></svg>
        </StepButton>
        <StepButton className="ltm-jump" off={atMax} label={t('ltm.maxLabel', { name: card.name })} onPress={() => set(card.maxRating)}>{t('ltm.max')}</StepButton>
      </div>

      <div className="ltm-stat-group">
        <h3 className="ltm-stat-title">{t('ltm.points')}</h3>
        <dl className="ltm-cost">
          <div><dt>{t('ltm.spent')}</dt><dd className="ltm-spent">{points(spent)}</dd></div>
          <div><dt>{t('ltm.next')}</dt><dd>{atMax ? t('ltm.atMax') : points(next)}</dd></div>
          <div><dt>{t('ltm.until', { max: card.maxRating })}</dt><dd>{points(left)}</dd></div>
        </dl>
        {spent !== null && total !== null && total > 0 && (
          <div
            className="ltm-bar"
            role="progressbar"
            aria-label={t('ltm.spentOf', { name: card.name })}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={spent}
            aria-valuetext={t('ltm.spentValue', { spent: formatPoints(spent), total: formatPoints(total) })}
          >
            <span style={{ transform: `scaleX(${spent / total})` }} />
          </div>
        )}
      </div>

      <StatGroup title={t('ltm.fcStats')} rows={stats.filter((s) => FC_KEYS.has(s.key))} />
      <StatGroup title={t('ltm.gameStats')} rows={stats.filter((s) => !FC_KEYS.has(s.key))} />
    </article>
  );
});
