import { memo, type CSSProperties } from 'react';
import { Card } from '../../components/Card';
import type { CardStyle } from '../../data/types';
import type { IndexedPlayer } from '../../lib/cards/playerFilters';
import { OriginTag } from './OriginTag';
import { StatBox } from './StatBox';

export const ROW_HEIGHT = 66;
/** The whole card, small (user's decision 08-12-2026: the card with its design, not only the face). */
const ROW_CARD_WIDTH = 50;
const FC_KEYS = ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'] as const;
const MF_KEYS = ['att', 'ctl', 'def'] as const;
const DEFAULT_RARITY_COLOR = '#8e7e60';

interface Props {
  entry: IndexedPlayer;
  /** Zero-based position in the filtered list (aria-rowindex / roving focus). */
  index: number;
  /** Rarity colour of the card background (cardStyles[cardBg].accent). */
  accent: string | undefined;
  /** Design of the card (cardStyles[cardBg]). */
  cardStyle: CardStyle | undefined;
  selected: boolean;
  offset: number;
  onOpen: (e: IndexedPlayer, row: HTMLElement) => void;
}


function PlayerRowView({ entry, index, accent, cardStyle, selected, offset, onOpen }: Props) {
  const { p } = entry;
  const style = {
    height: ROW_HEIGHT, transform: `translateY(${offset}px)`, '--rar': accent ?? DEFAULT_RARITY_COLOR,
  } as CSSProperties;
  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- Enter/Space/arrows are handled once for all rows in PlayersTable (keydown delegation)
    <div
      role="row" tabIndex={0} data-index={index} aria-rowindex={index + 2} aria-selected={selected}
      className={`pl-row${index % 2 ? ' odd' : ''}${selected ? ' selected' : ''}`} style={style}
      aria-label={`${p.name}, ${p.rating}, ${p.pos}`}
      onClick={(ev) => onOpen(entry, ev.currentTarget)}
    >
      <div role="gridcell" className="pl-cell pl-cardcell">
        <Card player={p} style={cardStyle} width={ROW_CARD_WIDTH} interactive={false} />
      </div>
      <div role="gridcell" className="pl-cell pl-namecell">
        <b title={p.name}>{p.name}</b>
        <small title={entry.rarity}>{entry.rarity}</small>
      </div>
      <div role="gridcell" className="pl-cell pl-center"><StatBox value={p.rating} big /></div>
      <div role="gridcell" className="pl-cell pl-poscell">
        <b>{p.pos}</b>
        {p.alt.length > 0 && <small title={p.alt.join(', ')}>{p.alt.join(' ')}</small>}
      </div>
      <div role="gridcell" className="pl-cell pl-text" title={entry.nation}>{entry.nation}</div>
      <div role="gridcell" className="pl-cell pl-text" title={entry.league}>{entry.league}</div>
      <div role="gridcell" className="pl-cell pl-text" title={entry.club}>{entry.club}</div>
      {FC_KEYS.map((k) => (
        <div role="gridcell" key={k} className="pl-cell pl-center"><StatBox value={p[k]} /></div>
      ))}
      {MF_KEYS.map((k) => (
        <div role="gridcell" key={k} className={`pl-cell pl-center${k === 'att' ? ' pl-sep' : ''}`}><StatBox value={p[k]} /></div>
      ))}
      <div role="gridcell" className="pl-cell pl-center pl-sep"><OriginTag origin={entry.origin} /></div>
    </div>
  );
}

/** Memoised: while scrolling, rows that stay on screen are not re-rendered. */
export const PlayerRow = memo(PlayerRowView);
