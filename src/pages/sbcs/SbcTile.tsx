import { SbcBadge } from '../../components/SbcBadge';
import type { DataBundle } from '../../data/types';
import { leadReward, type BrowseItem } from '../../lib/sbc/sbcBrowse';
import { DIFFICULTY_LABELS, sbcSummary } from '../../lib/sbc/sbcText';
import { rewardView } from '../../lib/sbc/rewardText';
import { RewardArt } from './RewardArt';

const TILE_CARD_WIDTH = 124;

interface Props { item: BrowseItem; data: DataBundle; isNew: boolean; onOpen: (item: BrowseItem) => void }

/** One box of the SBC browser: a group (its SBCs and group reward) or a single SBC (requirements and reward). */
export function SbcTile({ item, data, isNew, onOpen }: Props) {
  const { sbc, section } = item;
  const name = sbc ? sbc.name : section.title;
  const reward = leadReward(item);
  const rewardName = reward ? rewardView(reward, data.rewards, data.lookups, data.byId).title : null;
  const lines = sbc
    ? [sbcSummary(sbc.conditions), sbc.difficulty ? DIFFICULTY_LABELS[sbc.difficulty] ?? sbc.difficulty : ''].filter(Boolean)
    : [`${section.sbcs.length} ${section.sbcs.length === 1 ? 'SBC' : 'SBCs'}`];
  return (
    <div className="sbcb-tile">
      <button type="button" className="sbcb-hit" aria-label={`${name}${isNew ? ' (nuevo)' : ''}. Ver`} onClick={() => onOpen(item)} />
      {isNew && <span className="sbcb-new" aria-hidden="true">NEW</span>}
      <header className="sbcb-tile-head">
        <SbcBadge badge={sbc ? sbc.badge : section.badge} size={34} lazy />
        <h3 className="sbcb-tile-name">{name}</h3>
      </header>
      <div className="sbcb-tile-art">{reward && <RewardArt reward={reward} data={data} cardWidth={TILE_CARD_WIDTH} />}</div>
      {rewardName && <p className="sbcb-tile-reward">{rewardName}</p>}
      <ul className="sbcb-tile-meta">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      {!sbc && section.desc && <p className="sbcb-tile-desc" lang="en">{section.desc}</p>}
      {sbc && sbc.numAvailable > 1 && <span className="sbc-pill sbcb-repeat" title={`Se puede completar ${sbc.numAvailable} veces`}>×{sbc.numAvailable}</span>}
    </div>
  );
}

/** A grid of tiles, 4 per row on wide windows. */
export function SbcTileGrid({ items, data, isNew, onOpen, empty }: {
  items: readonly BrowseItem[]; data: DataBundle; isNew: (item: BrowseItem) => boolean; onOpen: (item: BrowseItem) => void; empty: string;
}) {
  if (items.length === 0) return <p className="sbc-empty panel">{empty}</p>;
  return (
    <ul className="sbcb-grid">
      {items.map((it) => <li key={it.key}><SbcTile item={it} data={data} isNew={isNew(it)} onOpen={onOpen} /></li>)}
    </ul>
  );
}
