import { Card } from '../../components/Card';
import type { DataBundle, Player, SbcReward } from '../../data/types';
import { cardBgUrl, hideOnError, rewardUrl } from '../../lib/cards/assets';
import { rewardView } from '../../lib/sbc/rewardText';

interface Props {
  reward: SbcReward;
  data: DataBundle;
  /** Width of a reward card (pack art scales with the box it sits in). */
  cardWidth: number;
  onOpenCard?: (card: Player) => void;
}

/** The picture of a reward: the actual card when it gives one, else the game's pack art, else the card type background. */
export function RewardArt({ reward, data, cardWidth, onOpenCard }: Props) {
  const v = rewardView(reward, data.rewards, data.lookups, data.byId);
  if (v.cards[0]) {
    return <Card player={v.cards[0]} style={data.cardStyles[v.cards[0].cardBg]} width={cardWidth} interactive={false} onClick={onOpenCard} />;
  }
  if (v.img) return <img src={rewardUrl(v.img)} alt="" loading="lazy" onError={hideOnError} />;
  if (v.cardBg) return <img className="sbc-reward-bg" src={cardBgUrl(v.cardBg)} alt="" loading="lazy" onError={hideOnError} />;
  return null;
}
