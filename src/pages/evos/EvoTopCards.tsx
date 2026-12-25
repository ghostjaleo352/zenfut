import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Card } from '../../components/Card';
import { StatsPanel } from '../../components/StatsPanel';
import type { DataBundle } from '../../data/types';
import { eliteStages, FULL_CHEM, totalPoints } from '../../engine/evolutions';
import { EliteEvoChain } from './EliteEvoChain';
import { evoIconUrl, prefersReducedMotion } from '../../lib/cards/assets';
import {
  bestPair, EVO_METRICS, statTotal, metricValue, TOP_EVOLVED, withPicked, type EvoEntry, type EvoMetric, type EvolvedPair,
} from '../../lib/evo/evoView';
import { statGains } from '../../lib/evo/statGains';
import { useElementWidth } from '../../lib/platform/useElementWidth';
import { usePlayerSheet } from '../players/usePlayerSheet';
import { useT } from '../../lib/i18n/useT';
import { Rich } from '../../lib/i18n/Rich';

const GAP = 16;
const MIN_CARD = 130;
const MAX_CARD = 200;

interface Props {
  entry: EvoEntry;
  /** The most OP evolved cards, best first (see topEvolved). */
  top: readonly EvolvedPair[];
  /** The card picked in the eligible table, shown first. */
  picked: EvolvedPair | null;
  data: DataBundle;
  /** What "most OP" ranks by (the cards in `top` are already ordered with it). */
  metric: EvoMetric;
  onMetric: (metric: EvoMetric) => void;
  /** Standard evos only: add a card, evolved, to the user's own cards. */
  onAdd?: (pair: EvolvedPair) => void;
  isAdded?: (pair: EvolvedPair) => boolean;
}

/** Five cards fit in the row at any window size, never wider than MAX_CARD. */
function cardWidthFor(rowWidth: number): number {
  const fit = Math.floor((rowWidth - GAP * (TOP_EVOLVED - 1)) / TOP_EVOLVED);
  return Math.max(MIN_CARD, Math.min(MAX_CARD, fit));
}

/** The most OP cards an evolution can give, at its last level, with a switch to see them as base cards. */
export function EvoTopCards({ entry, top, picked, data, metric, onMetric, onAdd, isAdded }: Props) {
  const t = useT();
  const rowRef = useRef<HTMLOListElement>(null);
  const sheet = usePlayerSheet(data);
  const [showBase, setShowBase] = useState(false);
  const cardWidth = cardWidthFor(useElementWidth(rowRef, MAX_CARD * TOP_EVOLVED));
  const shownPairs = withPicked(top, picked);
  const rankOf = (pair: EvolvedPair) => top.findIndex((t) => t.base.id === pair.base.id) + 1;
  const maxLevel = entry.points.length;
  const points = totalPoints(entry.points);
  // An elite evo is one fixed card (its final stage), so no ranking and singular texts.
  const single = entry.kind === 'elite';
  // An elite evo with its whole chain in the data is shown as that chain (base card -> each level), smallest to biggest.
  const chain = single && entry.elite ? eliteStages(entry.elite, data.byId) : [];
  const showChain = chain.length > 1;
  const metricInfo = EVO_METRICS.find((m) => m.key === metric) ?? EVO_METRICS[0];
  const kindText = metric === 'general' ? t('evos.top.general') : t('evos.top.inMetric', { metric: metricInfo.label.toLowerCase() });
  let title = t('evos.top.title', { n: top.length, kind: kindText });
  if (single) title = t('evos.top.titleElite');
  else if (top.length === 1) title = t('evos.top.titleOne', { kind: kindText });
  let sub = t('evos.top.sub', { level: maxLevel, points, short: metricInfo.short });
  if (single) sub = showBase ? t('evos.top.subEliteBase') : t('evos.top.subElite', { level: maxLevel, points });
  if (showChain) sub = t('evos.top.subChain', { level: maxLevel, points });
  else if (showBase) sub = t('evos.top.subBase');
  // Also announces a card picked in the table, which jumps to the front of the row.
  const pickedNote = picked ? t('evos.top.picked', { name: picked.base.name }) : '';

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || prefersReducedMotion()) return undefined;
    const tween = gsap.fromTo(row.querySelectorAll('.card-wrap'), { autoAlpha: 0.4, scale: 0.94 }, {
      autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power2.out', stagger: 0.03, clearProps: 'opacity,visibility,transform',
    });
    return () => { tween.kill(); };
  }, [showBase, picked]);

  return (
    <section className="evo-top panel reveal" aria-labelledby="evo-top-title">
      <header className="evo-top-head">
        <div>
          <h2 id="evo-top-title" className="gen-h2">{title}</h2>
          <p className="evo-top-sub" aria-live="polite">{sub}{pickedNote}</p>
        </div>
        {!single && (
          <div className="evo-levels evo-metrics" role="group" aria-label={t('evos.top.metricLabel')}>
            {EVO_METRICS.map((m) => (
              <button key={m.key} type="button" className={metric === m.key ? 'on' : undefined} aria-pressed={metric === m.key} onClick={() => onMetric(m.key)}>
                {m.label}
              </button>
            ))}
          </div>
        )}
        {!showChain && <div className="evo-levels" role="group" aria-label={t('evos.top.versionLabel')}>
          <button type="button" className={showBase ? undefined : 'on'} aria-pressed={!showBase} onClick={() => setShowBase(false)}>
            {t(single ? 'evos.top.evolvedOne' : 'evos.top.evolved')}
          </button>
          <button type="button" className={showBase ? 'on' : undefined} aria-pressed={showBase} onClick={() => setShowBase(true)}>
            {t('evos.top.base')}
          </button>
        </div>}
      </header>

      {showChain && <div {...sheet.bind}><EliteEvoChain stages={chain} points={entry.points} data={data} onOpen={sheet.open} /></div>}
      {!showChain && <ol ref={rowRef} className="evo-top-row" style={{ gap: GAP }} {...sheet.bind}>
        {shownPairs.map((pair) => {
          const shown = showBase ? pair.base : pair.evolved;
          const isPicked = pair.base.id === picked?.base.id;
          const rank = rankOf(pair);
          const rankLabel = single ? '' : `#${rank}`;
          const label = isPicked ? (rank && !single ? t('evos.top.pickedRank', { rank }) : t('evos.top.pickedTag')) : rankLabel;
          return (
            <li key={pair.base.id} className={`evo-top-item${isPicked ? ' picked' : ''}`} style={{ width: cardWidth }}>
              {label && <span className="evo-top-rank">{label}</span>}
              <Card player={shown} style={data.cardStyles[shown.cardBg]} width={cardWidth} interactive={false} onClick={sheet.open} />
              <StatsPanel
                player={shown} gains={showBase ? undefined : statGains(shown, pair.base)}
                hot={metric === 'op' ? bestPair(shown).stats : [metric]}
              />
              <p className="evo-top-total">
                {t('evos.top.total')} <b>{statTotal(shown)}</b>
                {metric === 'op' && <span className="evo-top-metric"> · <b>{bestPair(shown).label} {bestPair(shown).sum}</b></span>}
                {metric !== 'general' && metric !== 'op' && <span className="evo-top-metric"> · {metricInfo.label} <b>{metricValue(shown, metric)}</b></span>}
              </p>
              {onAdd && isAdded && !showBase && (
                <button type="button" className="pl-btn evo-add" disabled={isAdded(pair)} onClick={() => onAdd(pair)}>
                  {t(isAdded(pair) ? 'evos.top.inMine' : 'evos.top.add')}
                </button>
              )}
            </li>
          );
        })}
      </ol>}

      {entry.fullChem && (
        <p className={`evo-chem-note${!showBase && shownPairs[0]?.evolved.specialChem === FULL_CHEM ? ' on' : ''}`}>
          <img src={evoIconUrl('evos_list_spcial_chem')} alt="" width={22} height={22} />
          <span><Rich k="evos.top.fullChem" params={{ level: maxLevel }} /></span>
        </p>
      )}
      {sheet.sheet}
    </section>
  );
}
