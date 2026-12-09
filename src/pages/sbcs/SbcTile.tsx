import { SbcBadge } from '../../components/SbcBadge';
import type { DataBundle } from '../../data/types';
import { leadReward, type BrowseItem } from '../../lib/sbc/sbcBrowse';
import { difficultyLabel, sbcSummary } from '../../lib/sbc/sbcText';
import { useT } from '../../lib/i18n/useT';
import { rewardView } from '../../lib/sbc/rewardText';
import { RewardArt } from './RewardArt';

const TILE_CARD_WIDTH = 124;

interface Props { item: BrowseItem; data: DataBundle; isNew: boolean; onOpen: (item: BrowseItem) => void }

/** One box of the SBC browser: a group (its SBCs and group reward) or a single SBC (requirements and reward). */
export function SbcTile({ item, data, isNew, onOpen }: Props) {
  const t = useT();
  const { sbc, section } = item;
  const name = sbc ? sbc.name : section.title;
  const reward = leadReward(item);
  const rewardName = reward ? rewardView(reward, data.rewards, data.lookups, data.byId).title : null;
  const lines = sbc
    ? [sbcSummary(sbc.conditions), sbc.difficulty ? difficultyLabel(sbc.difficulty) : ''].filter(Boolean)
    : [t.n('sbc.browse.count', section.sbcs.length)];
  return (
    <div className="sbcb-tile">
      <button type="button" className="sbcb-hit" aria-label={t(isNew ? 'sbc.browse.openTileNew' : 'sbc.browse.openTile', { name })} onClick={() => onOpen(item)} />
      {isNew && <span className="sbcb-new" aria-hidden="true">NEW</span>}
      <header className="sbcb-tile-head">
        <SbcBadge badge={sbc ? sbc.badge : section.badge} size={34} lazy />
        <h3 className="sbcb-tile-name">{name}</h3>
      </header>
      <div className="sbcb-tile-art">{reward && <RewardArt reward={reward} data={data} cardWidth={TILE_CARD_WIDTH} />}</div>
      {rewardName && <p className="sbcb-tile-reward">{rewardName}</p>}
      <ul className="sbcb-tile-meta">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      {!sbc && section.desc && <p className="sbcb-tile-desc" lang="en">{section.desc}</p>}
      {sbc && sbc.numAvailable > 1 && <span className="sbc-pill sbcb-repeat" title={t('sbc.list.repeatTitle', { n: sbc.numAvailable })}>×{sbc.numAvailable}</span>}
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
