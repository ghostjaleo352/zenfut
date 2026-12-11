import type { DataBundle, Player, SbcReward } from '../../data/types';
import { RewardArt } from './RewardArt';
import { rewardView } from '../../lib/sbc/rewardText';
import { useT } from '../../lib/i18n/useT';

const REWARD_CARD_WIDTH = 64;
const COMPACT_CARD_WIDTH = 44;

interface Props { title: string; note?: string; rewards: readonly SbcReward[]; data: DataBundle;
  /** Smaller art and tighter rows, for narrow side columns. */
  compact?: boolean;
  /** When given, the reward cards open this (the player sheet); otherwise they are plain pictures. */
  onOpenCard?: (card: Player) => void;
  /** A text that replaces a reward's own description (e.g. the cards a random pool can give). */
  describe?: (reward: SbcReward) => string | null }

/** Rewards with the game's pack art (or the actual reward card), official name and a description in the interface language. */
export function RewardList({ title, note, rewards, data, compact = false, onOpenCard, describe }: Props) {
  useT(); // the descriptions (rewardView) follow the language
  if (!rewards.length) return null;
  return (
    <section className="sbc-card panel" aria-label={title}>
      <h2 className="gen-h2">{title}</h2>
      {note && <p className="sbc-muted">{note}</p>}
      <ul className={`sbc-rewards${compact ? ' compact' : ''}`}>
        {rewards.map((r, i) => {
          const v = rewardView(r, data.rewards, data.lookups, data.byId);
          const detail = describe?.(r) ?? v.detail;
          return (
            <li key={`${r.type}-${i}`} className="sbc-reward">
              <span className="sbc-reward-art">
                <RewardArt reward={r} data={data} cardWidth={compact ? COMPACT_CARD_WIDTH : REWARD_CARD_WIDTH} onOpenCard={onOpenCard} />
              </span>
              <span className="sbc-reward-text">
                <b>{v.title}{v.amount && <em> {v.amount}</em>}</b>
                {detail && <span>{detail}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
