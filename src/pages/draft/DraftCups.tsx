import type { SyntheticEvent } from 'react';
import type { DataBundle, DraftCup, Player } from '../../data/types';
import { draftCupBadgePngUrl, draftCupBadgeUrl, hideOnError } from '../../lib/cards/assets';
import { cupLeadReward, isCardPool, poolCards, shownReward } from '../../lib/draft/draftCups';
import { useT } from '../../lib/i18n/useT';
import { t as tr } from '../../lib/i18n';
import { objectiveConditionText } from '../../lib/objectives/objectiveText';
import { rewardView } from '../../lib/sbc/rewardText';
import { RewardArt } from '../sbcs/RewardArt';
import { RewardList } from '../sbcs/RewardList';

const TILE_CARD_WIDTH = 124;
const DETAIL_CARD_WIDTH = 190;

/**
 * A cup's badge: the installed one (.webp), else the one the updater downloaded (.png, a new weekly cup), else the
 * game's default cup badge.
 */
export function CupBadge({ cup, size }: { cup: DraftCup; size: number }) {
  const onError = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const step = Number(img.dataset.fallback ?? '0');
    if (step === 0 && cup.badge) {
      img.dataset.fallback = '1';
      img.src = draftCupBadgePngUrl(cup.badge);
      return;
    }
    if (step < 2) {
      img.dataset.fallback = '2';
      img.src = draftCupBadgeUrl('');
      return;
    }
    hideOnError(e);
  };
  return <img className="cup-badge" src={draftCupBadgeUrl(cup.badge)} alt="" width={size} height={size} loading="lazy" onError={onError} />;
}

/** "Italy: Min 3": the squad condition that boosts the draft. */
function BoostLine({ cup, data }: { cup: DraftCup; data: DataBundle }) {
  const t = useT();
  if (!cup.boost) return null;
  const c = objectiveConditionText(cup.boost, data.lookups);
  return (
    <p className="cup-boost">
      <span className="cup-boost-tag">{t('draft.boost')}</span>
      {c.icon && <img src={c.icon} alt="" width={18} height={18} onError={hideOnError} />}
      <span>{c.label}: {c.target}</span>
    </p>
  );
}

/** One cup: badge and name, its card, the boost and how many rewards it gives. */
function CupTile({ cup, data, onOpen }: { cup: DraftCup; data: DataBundle; onOpen: (cup: DraftCup) => void }) {
  const t = useT();
  const lead = cupLeadReward(cup);
  const leadName = lead ? rewardView(lead, data.rewards, data.lookups, data.byId).title : null;
  return (
    <div className="sbcb-tile cup-tile">
      <button type="button" className="sbcb-hit" aria-label={t('draft.openCup', { name: cup.name })} onClick={() => onOpen(cup)} />
      <header className="sbcb-tile-head">
        <CupBadge cup={cup} size={34} />
        <h3 className="sbcb-tile-name">{cup.name}</h3>
      </header>
      <div className="sbcb-tile-art">{lead && <RewardArt reward={lead} data={data} cardWidth={TILE_CARD_WIDTH} />}</div>
      {leadName && <p className="sbcb-tile-reward">{leadName}</p>}
      <BoostLine cup={cup} data={data} />
      <ul className="sbcb-tile-meta"><li>{t.n('draft.rewardsCount', cup.rewards.length)}</li></ul>
    </div>
  );
}

/** Draft > Copas: every Draft Cup of the game (the daily ones left out), newest first, 4 per row. */
export function DraftCupGrid({ data, onOpen }: { data: DataBundle; onOpen: (cup: DraftCup) => void }) {
  const t = useT();
  const cups = data.draftCups ?? [];
  if (!cups.length) return <p className="panel draft-empty">{t('draft.cupsEmpty')}</p>;
  return (
    <ul className="sbcb-grid">
      {cups.map((c) => <li key={c.id}><CupTile cup={c} data={data} onOpen={onOpen} /></li>)}
    </ul>
  );
}

/** "Una al azar entre: Verbruggen 89, Grimaldo 88, Konsa 89" for a cup whose card is one of several (null otherwise). */
function poolText(cup: DraftCup, data: DataBundle): string | null {
  const pool = cup.rewards.find(isCardPool);
  const cards = pool ? poolCards(pool, data.byId) : [];
  return cards.length ? tr('draft.poolDetail', { names: cards.map((p) => `${p.name} ${p.rating}`).join(', ') }) : null;
}

/**
 * One cup, informative like a Draft League box: badge, name and boost, its card big, and every reward for winning it.
 * A card opens its full sheet.
 */
export function DraftCupDetail({ cup, data, onOpenCard }: { cup: DraftCup; data: DataBundle; onOpenCard: (card: Player) => void }) {
  const t = useT();
  const lead = cupLeadReward(cup);
  const titleId = `cup-${cup.id}`;
  return (
    <article className="panel draft-league cup-detail reveal" aria-labelledby={titleId}>
      <div className="draft-league-head">
        <CupBadge cup={cup} size={72} />
        <h2 id={titleId} className="draft-league-name">{cup.name}</h2>
        <BoostLine cup={cup} data={data} />
      </div>
      <div className="cup-detail-body">
        {lead?.type === 'card' && (
          <div className="cup-detail-card"><RewardArt reward={lead} data={data} cardWidth={DETAIL_CARD_WIDTH} onOpenCard={onOpenCard} /></div>
        )}
        <RewardList
          title={t('draft.cupRewards')} rewards={cup.rewards.map(shownReward)} data={data} onOpenCard={onOpenCard}
          describe={(r) => (r.type === 'card' && !r.ids?.length ? poolText(cup, data) : null)}
        />
      </div>
    </article>
  );
}
