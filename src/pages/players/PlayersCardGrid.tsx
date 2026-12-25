import { useEffect, useRef, type CSSProperties } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Card } from '../../components/Card';
import type { CardStyle } from '../../data/types';
import type { IndexedPlayer } from '../../lib/cards/playerFilters';
import { useElementWidth } from '../../lib/platform/useElementWidth';
import { useT } from '../../lib/i18n/useT';
import { OriginTag } from './OriginTag';

/** "Cartas" view of Jugadores: the same filtered and sorted list as big cards, a few per row (virtualised by rows). */
const CARD_W = 168;
const CELL_GAP = 18;
const PAD = 18;
/** Card height (components/Card.css 645 / 791) plus the lines under it. */
const ROW_H = Math.round((CARD_W * 791) / 645) + 66;
const OVERSCAN = 3;

interface Props {
  rows: IndexedPlayer[];
  cardStyles: Record<string, CardStyle>;
  selectedId: string | null;
  onOpen: (entry: IndexedPlayer, el: HTMLElement) => void;
  onClearFilters: () => void;
  stale: boolean;
}

export function PlayersCardGrid({ rows, cardStyles, selectedId, onOpen, onClearFilters, stale }: Props) {
  const t = useT();
  const scrollRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(scrollRef, 1100);
  const perRow = Math.max(1, Math.floor((width - PAD * 2 + CELL_GAP) / (CARD_W + CELL_GAP)));
  const lines = Math.ceil(rows.length / perRow);
  // The rows are centred in the box (no empty strip on the right).
  const left = Math.max(PAD, (width - (perRow * (CARD_W + CELL_GAP) - CELL_GAP)) / 2);

  const virtualizer = useVirtualizer({
    count: lines,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_H + CELL_GAP,
    overscan: OVERSCAN,
  });

  // A new filter/sort result always starts at the top.
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [rows]);

  return (
    <div ref={scrollRef} className={`pl-scroll pl-cards-scroll${stale ? ' stale' : ''}`}>
      <ul className="pl-cards" aria-label={t('players.cardsLabel')} style={{ height: virtualizer.getTotalSize() + PAD * 2 }}>
        {virtualizer.getVirtualItems().flatMap((line) => rows.slice(line.index * perRow, (line.index + 1) * perRow).map((entry, col) => {
          const { p } = entry;
          const style = {
            transform: `translate(${left + col * (CARD_W + CELL_GAP)}px, ${PAD + line.start}px)`, width: CARD_W, height: ROW_H,
            '--rar': cardStyles[p.cardBg]?.accent ?? '#8e7e60',
          } as CSSProperties;
          return (
            <li key={p.id} className={`pl-cardcell-big${p.id === selectedId ? ' selected' : ''}`} style={style}>
              <button type="button" className="pl-cardbtn" aria-label={`${p.name}, ${p.rating}, ${p.pos}`} onClick={(ev) => onOpen(entry, ev.currentTarget)}>
                <Card player={p} style={cardStyles[p.cardBg]} width={CARD_W} interactive={false} />
                <span className="pl-cardmeta">
                  <small title={entry.rarity}>{entry.rarity}</small>
                  <span className="pl-cardsub" title={`${entry.club} · ${entry.league}`}>{entry.club}</span>
                </span>
              </button>
              <OriginTag origin={entry.origin} />
            </li>
          );
        }))}
      </ul>
      {rows.length === 0 && (
        <div className="pl-empty" role="status">
          <p className="pl-empty-title">{t('players.emptyTitle')}</p>
          <p className="pl-empty-sub">{t('players.emptySub')}</p>
          <button type="button" className="pl-btn" onClick={onClearFilters}>{t('players.clearFilters')}</button>
        </div>
      )}
    </div>
  );
}
