import type { CSSProperties } from 'react';
import type { DataBundle } from '../../data/types';
import type { HlClues, HlStat } from '../../engine/higherLower';
import { cardBgUrl, clubUrl, hideOnError, nationUrl } from '../../lib/cards/assets';
import '../../components/Card.css';

const FACE_STATS = ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'] as const;
/** Without a card type clue the "?" card still has a card's shape: a plain design, darkened (styles/higherLower.css). */
const GHOST_DESIGN = 'rare_gold';

/**
 * The next card before it is known: the design of the clue's card type (or an empty frame), the clue's position,
 * nation and club, and "?" for every value, with the stat the game asks about highlighted.
 */
export function MysteryCard({ clues, stat, width, data }: { clues: HlClues; stat: HlStat | null; width: number; data: DataBundle }) {
  const sample = clues.color ? data.players.find((p) => p.color === clues.color) : undefined;
  const style = sample ? data.cardStyles[sample.cardBg] : undefined;
  const vars = {
    width, '--card-text': style?.text ?? '#f7f3ea', '--card-accent': style?.accent ?? '#f7f3ea',
    '--card-top': style?.top ?? '#f7f3ea', '--card-bottom': style?.bottom ?? '#f7f3ea', '--card-bottom2': style?.bottom2 ?? '#f7f3ea',
  } as CSSProperties;
  const playerName = clues.baseId !== null ? data.players.find((p) => p.baseId === clues.baseId)?.name : undefined;
  const on = (s: HlStat) => (stat === s ? ' card-stat-on' : '');
  return (
    <figure className="card-wrap" style={{ width }}>
      <div className={`card hl-mystery${sample ? '' : ' hl-mystery-blank'}`} style={vars} aria-hidden="true">
        {sample
          ? <img className="card-bg" src={cardBgUrl(sample.cardBg)} alt="" draggable={false} />
          : <img className="card-bg hl-mystery-ghost" src={cardBgUrl(GHOST_DESIGN)} alt="" draggable={false} onError={hideOnError} />}
        <div className="hl-mystery-q">?</div>
        <div className={`card-rating${on('rating')}`}>?</div>
        <div className="card-pos">{clues.pos ?? ''}</div>
        <div className="card-name">{playerName ?? ''}</div>
        <div className="card-stats">
          {FACE_STATS.map((k) => <div key={k} className={`card-stat${on(k)}`}><span>{k}</span><b>?</b></div>)}
        </div>
        <div className="card-badges">
          {clues.nationId !== null && <img src={nationUrl(clues.nationId)} alt="" onError={hideOnError} />}
          {clues.clubId !== null && <img src={clubUrl(clues.clubId)} alt="" onError={hideOnError} />}
        </div>
      </div>
    </figure>
  );
}
