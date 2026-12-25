import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { Card } from '../../components/Card';
import { StatsPanel } from '../../components/StatsPanel';
import type { DataBundle, Player } from '../../data/types';
import { prefersReducedMotion } from '../../lib/cards/assets';
import { statTotal } from '../../lib/evo/evoView';
import { statGains } from '../../lib/evo/statGains';
import { useElementWidth } from '../../lib/platform/useElementWidth';
import { useT } from '../../lib/i18n/useT';

/** Size of each stage against the final card: the base card smallest, growing with every level (user, 25-12-2026). */
const SCALES = [0.6, 0.72, 0.86, 1];
const MAX_FINAL = 220;
const MIN_FINAL = 120;
const ARROW = 34;
const GAP = 10;
/** Card height / width (components/Card.css aspect-ratio 645 / 791) and the label above each card: cards share one centre line. */
const CARD_RATIO = 791 / 645;
const TAG_H = 22;
/** Narrowest column: the three stat boxes need this much room. */
const COLUMN_MIN = 172;

interface Props {
  /** Base card, then one card per level (engine/evolutions.ts eliteStages). */
  stages: readonly Player[];
  /** Points each level costs. */
  points: readonly number[];
  data: DataBundle;
  onOpen: (card: Player) => void;
}

const scaleAt = (i: number, count: number): number => SCALES[SCALES.length - count + i] ?? 1;

/** Every stage's column is as wide as the final card (stats the same size everywhere; only the cards grow). */
const columnWidth = (final: number): number => Math.max(COLUMN_MIN, final);

/** Width of the final card so the whole chain (columns and arrows) fits the row (never above MAX_FINAL). */
function finalWidth(rowWidth: number, count: number): number {
  const arrows = (count - 1) * (ARROW + GAP * 2);
  for (let w = MAX_FINAL; w > MIN_FINAL; w -= 4) if (count * columnWidth(w) + arrows <= rowWidth) return w;
  return MIN_FINAL;
}

/**
 * An elite evo as the chain of its cards: the base card (smallest), an arrow, each level's card a little bigger, and the
 * final card biggest. Every card shows its stats, the same size for all, and what it gained over the stage before
 * (user, 25-12-2026); the cards stand on one line so the stat rows line up. Cards open their full sheet.
 */
export function EliteEvoChain({ stages, points, data, onOpen }: Props) {
  const t = useT();
  const rowRef = useRef<HTMLOListElement>(null);
  const count = stages.length;
  const width = finalWidth(useElementWidth(rowRef, MAX_FINAL * 3.2), count);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || prefersReducedMotion()) return undefined;
    const tween = gsap.fromTo(row.querySelectorAll('.evo-chain-step, .evo-chain-arrow'), { autoAlpha: 0, x: -14 }, {
      autoAlpha: 1, x: 0, duration: 0.32, ease: 'power2.out', stagger: 0.07, clearProps: 'opacity,visibility,transform',
    });
    return () => { tween.kill(); };
  }, [stages]);

  let spent = 0;
  return (
    <ol ref={rowRef} className="evo-chain" aria-label={t('evos.top.chainLabel')}>
      {stages.map((card, i) => {
        if (i > 0) spent += points[i - 1] ?? 0;
        const isLast = i === count - 1;
        const label = i === 0 ? t('evos.top.chainBase') : t('evos.top.chainLevel', { level: i, points: spent });
        const cardW = Math.round(width * scaleAt(i, count));
        // Every card stands on the final card's bottom line (stat rows aligned); the arrow points at mid-height.
        const lift = (width - cardW) * CARD_RATIO;
        const previous = i > 0 ? stages[i - 1] : null;
        return (
          <li key={card.id} className={`evo-chain-item${isLast ? ' final' : ''}`}>
            {i > 0 && (
              <span className="evo-chain-arrow" aria-hidden="true" style={{ width: ARROW, marginInline: GAP, marginTop: TAG_H + width * CARD_RATIO * 0.6 - 9 }}>
                <svg viewBox="0 0 34 18"><path d="M2 9h26M21 2l8 7-8 7" /></svg>
              </span>
            )}
            <div className="evo-chain-step" style={{ width: columnWidth(width) }}>
              <span className="evo-chain-tag" style={{ marginTop: lift }}>{label}</span>
              <Card player={card} style={data.cardStyles[card.cardBg]} width={cardW} interactive={false} onClick={onOpen} />
              <StatsPanel player={card} gains={previous ? statGains(card, previous) : undefined} />
              <p className="evo-top-total">{t('evos.top.total')} <b>{statTotal(card)}</b></p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
