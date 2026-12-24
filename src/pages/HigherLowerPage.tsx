import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { Card, type StatKey } from '../components/Card';
import type { DataBundle, Player } from '../data/types';
import { hlCandidates, hlOdds, hlPool, hlRecommendation, type HlStat } from '../engine/higherLower';
import { prefersReducedMotion } from '../lib/cards/assets';
import { dispatchHl, readHlSession, subscribeHl, type HlAction } from '../lib/higherLower/hlSession';
import { useT } from '../lib/i18n/useT';
import { CardGrid } from './higherLower/CardGrid';
import { CluePickers } from './higherLower/CluePickers';
import { MysteryCard } from './higherLower/MysteryCard';
import { OddsButtons } from './higherLower/OddsButtons';
import { playHlTransfer } from './higherLower/hlTransfer';
import { closeSlotShutter } from './higherLower/hlSlotShutter';
import '../styles/higherLower.css';

const CARD_W = 210;

/**
 * Higher/Lower: the card on the table (left, the user marks the stat the game asks about), the next card (right: only
 * its stats until the user knows it), the clues the game gives about it, and the odds of HIGHER / LOWER over every card
 * that fits the clues. "Gané" moves the next card onto the table (asking which one it was if needed); "Perdí" restarts.
 */
export function HigherLowerPage({ data }: { data: DataBundle }) {
  const t = useT();
  // The run lives outside the page: leaving Higher/Lower and coming back keeps it (until the app is closed).
  const s = useSyncExternalStore(subscribeHl, readHlSession);
  const dispatch = (a: HlAction) => dispatchHl(a);
  const [squashing, setSquashing] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  const pool = useMemo(() => hlPool(data.players), [data.players]);
  const known = s.knownId ? data.byId.get(s.knownId) ?? null : null;
  const next = s.nextId ? data.byId.get(s.nextId) ?? null : null;
  const candidates = useMemo(() => hlCandidates(pool, s.clues, known, s.stat), [pool, s.clues, known, s.stat]);
  const odds = known && s.stat ? hlOdds(known, s.stat, next ? [next] : candidates) : null;
  const best = odds ? hlRecommendation(odds) : null;

  const styleOf = (p: Player) => data.cardStyles[p.cardBg];
  // Win with the next card known: it flies onto the known card in 3D (hlTransfer.ts) while the generator's shutter closes
  // the empty slot on the right; the round moves on behind it and the shutter rolls up on the new "?" card.
  const moveOn = () => {
    const table = tableRef.current;
    const slot = table?.querySelector<HTMLElement>('.hl-next-slot');
    const nextCard = slot?.querySelector<HTMLElement>('.card');
    const knownCard = table?.querySelector<HTMLElement>('.hl-col-known .card');
    if (prefersReducedMotion() || !slot || !nextCard || !knownCard) { dispatch({ type: 'advance' }); return; }
    setSquashing(true);
    const shutter = closeSlotShutter(nextCard);
    playHlTransfer(nextCard, knownCard, table, () => {
      // Committed at once, before the flying copy is removed: the new card is on the table in the same frame (no flash).
      flushSync(() => { setSquashing(false); dispatch({ type: 'advance' }); });
      shutter.open();
    });
  };
  const win = () => (s.nextId ? moveOn() : dispatch({ type: 'win' }));
  // The picker opened by "Gané": choosing the card that came up reveals it and moves it onto the table.
  const pickRevealed = (p: Player) => {
    dispatch({ type: 'next', id: p.id });
    dispatch({ type: 'cancelAsk' });
    window.setTimeout(moveOn, 0);
  };

  return (
    <section className="hl-page">
      <header className="gen-head reveal hl-head">
        <div>
          <h1 className="page-title">{t('higherLower.title')}</h1>
          <p className="gen-sub">{t('higherLower.sub')}</p>
        </div>
        <div className="hl-streak" aria-live="polite">
          <span>{t('higherLower.streak')}</span>
          <b>{s.streak}</b>
        </div>
      </header>

      <div ref={tableRef} className="hl-table">
        <div className="hl-col hl-col-known">
          <h2 className="hl-col-title">{t('higherLower.known')}</h2>
          {known ? (
            <>
              <div className="hl-card-slot">
                <Card player={known} style={styleOf(known)} width={CARD_W} interactive={false}
                  statMark={{ selected: s.stat, onPick: (stat: StatKey) => dispatch({ type: 'stat', stat: stat as HlStat }) }} />
              </div>
              <p className="hl-hint">{s.stat ? '' : t('higherLower.pickStat')}</p>
              <button type="button" className="updates-secondary hl-small" onClick={() => dispatch({ type: 'known', id: null })}>
                {t('higherLower.change')}
              </button>
            </>
          ) : (
            <p className="hl-hint hl-pick-hint">{t('higherLower.pickKnown')} ↓</p>
          )}
        </div>

        <div className="hl-col hl-col-next">
          <h2 className="hl-col-title">{t('higherLower.next')}</h2>
          <div className="hl-card-slot hl-next-slot">
            {next ? (
              <Card player={next} style={styleOf(next)} width={CARD_W} interactive={false} statMark={{ selected: s.stat }} />
            ) : (
              <MysteryCard clues={s.clues} stat={s.stat} width={CARD_W} data={data} />
            )}
          </div>
          {next && (
            <button type="button" className="updates-secondary hl-small" onClick={() => dispatch({ type: 'next', id: null })}>
              {t('higherLower.clearNext')}
            </button>
          )}
        </div>
      </div>

      {!known && (
        <div className="hl-known-picker panel">
          <CardGrid title={t('higherLower.pickKnown')} players={pool} styleOf={styleOf} requireQuery
            onPick={(p) => dispatch({ type: 'known', id: p.id })} />
        </div>
      )}

      <CluePickers data={data} pool={pool} clues={s.clues} onChange={(key, value) => dispatch({ type: 'clue', key, value })} />

      <OddsButtons odds={odds} best={best} candidates={next ? 1 : candidates.length} />

      <div className="hl-result">
        <button type="button" className="hl-won" disabled={!known || squashing} onClick={win}>{t('higherLower.won')}</button>
        <button type="button" className="hl-lost" disabled={!known || squashing} onClick={() => dispatch({ type: 'lose' })}>{t('higherLower.lost')}</button>
      </div>

      {s.askingNext ? (
        <div className="hl-ask panel" role="dialog" aria-label={t('higherLower.whichWasIt')}>
          <CardGrid title={t('higherLower.whichWasIt')} players={candidates} styleOf={styleOf} onPick={pickRevealed} />
          <button type="button" className="updates-secondary hl-small" onClick={() => dispatch({ type: 'cancelAsk' })}>{t('higherLower.cancel')}</button>
        </div>
      ) : (
        !next && known && (
          <details className="hl-fix">
            <summary>{t('higherLower.setNext')}</summary>
            <CardGrid players={candidates} styleOf={styleOf} onPick={(p) => dispatch({ type: 'next', id: p.id })} />
          </details>
        )
      )}
    </section>
  );
}
