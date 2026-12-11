import type { ReactNode } from 'react';
import { Card } from '../../components/Card';
import type { DataBundle, Player, SbcReward } from '../../data/types';
import { useT } from '../../lib/i18n/useT';
import { RewardArt } from '../sbcs/RewardArt';

const COLLAGE_SIDE = 122;
const COLLAGE_MID = 156;

export type DraftPlace = 'leagues' | 'cups';

interface Box { key: DraftPlace; title: string; count: number; latest: string | null; art: ReactNode[] }

/** The 3 cards of a box: the first one big in the middle, the others tilted behind it (same look as the SBC home). */
function Collage({ items }: { items: ReactNode[] }) {
  return (
    <div className="sbcb-collage" aria-hidden="true">
      {items.map((node, i) => <span key={i} className={`sbcb-collage-item n${i}`}>{node}</span>)}
    </div>
  );
}

interface Props {
  data: DataBundle;
  /** The 3 league cards (best first) and the lead rewards of the 3 newest cups. */
  leagueCards: readonly Player[];
  cupRewards: readonly SbcReward[];
  onOpen: (place: DraftPlace) => void;
}

/** Draft's first screen: Ligas and Copas as two big boxes with their 3 cards, like the SBC home. */
export function DraftHome({ data, leagueCards, cupRewards, onOpen }: Props) {
  const t = useT();
  const leagues = data.draft?.leagues ?? [];
  const cups = data.draftCups ?? [];
  const cardArt = (p: Player, i: number) => (
    <Card player={p} style={data.cardStyles[p.cardBg]} width={i === 0 ? COLLAGE_MID : COLLAGE_SIDE} interactive={false} />
  );
  const boxes: Box[] = [
    { key: 'leagues', title: t('draft.home.leagues'), count: leagues.length, latest: leagues[0]?.name ?? null, art: leagueCards.map(cardArt) },
    {
      key: 'cups', title: t('draft.home.cups'), count: cups.length, latest: cups[0]?.name ?? null,
      art: cupRewards.map((r, i) => <RewardArt reward={r} data={data} cardWidth={i === 0 ? COLLAGE_MID : COLLAGE_SIDE} />),
    },
  ];
  return (
    <ul className="sbcb-home draft-home" aria-label={t('draft.home.label')}>
      {boxes.map((b) => (
        <li key={b.key}>
          <div className={`sbcb-apt draft-apt-${b.key}`}>
            <button type="button" className="sbcb-hit" aria-label={t('draft.home.open', { name: b.title })} onClick={() => onOpen(b.key)} />
            <Collage items={b.art} />
            <div className="sbcb-apt-info">
              <h2 className="sbcb-apt-title">{b.title}</h2>
              <dl className="sbcb-apt-facts">
                <div><dt>{t('draft.home.count')}</dt><dd>{b.count}</dd></div>
              </dl>
              {b.latest && <p className="sbcb-apt-latest"><span>{t('draft.home.latest')}</span> {b.latest}</p>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
