import { useCallback, useRef, useState } from 'react';
import { BackHeader, unsavedEscapeNotice } from '../components/BackHeader';
import { scrollMainTop } from '../components/MobileBack';
import { BRAND } from '../brand';
import type { DataBundle, SpecialBadge } from '../data/types';
import { useEscapeBack } from '../hooks/useEscapeBack';
import { withGameName } from '../lib/badges/specialBadges';
import { badgeImgUrl, hideOnError } from '../lib/cards/assets';
import { useT } from '../lib/i18n/useT';
import { RewardList } from './sbcs/RewardList';
import '../styles/sbcBrowse.css';
import '../styles/sbcs.css';
import '../styles/draft.css';
import '../styles/badges.css';

const GAME = BRAND.gameName ?? BRAND.productName;
const text = (s: string) => withGameName(s, GAME);

/** "Evento: Pack Duos" for a badge the game only shows while its event runs. */
function EventTag({ badge }: { badge: SpecialBadge }) {
  const t = useT();
  if (!badge.mode) return null;
  const known = badge.mode === 'higherLower' || badge.mode === 'packDuos';
  const mode = known ? t(`badges.modes.${badge.mode as 'higherLower' | 'packDuos'}`) : badge.mode;
  return <span className="badge-event">{t('badges.event', { mode })}</span>;
}

function BadgeTile({ badge, onOpen }: { badge: SpecialBadge; onOpen: (b: SpecialBadge) => void }) {
  const t = useT();
  const title = text(badge.title);
  return (
    <div className="sbcb-tile badge-tile">
      <button type="button" className="sbcb-hit" aria-label={t('badges.open', { name: title })} onClick={() => onOpen(badge)} />
      <div className="badge-tile-art">
        {badge.image && <img src={badgeImgUrl(badge.image)} alt="" width={132} height={132} loading="lazy" onError={hideOnError} />}
      </div>
      <h3 className="badge-tile-name">{title}</h3>
      <p className="badge-tile-desc">{text(badge.desc)}</p>
      <EventTag badge={badge} />
    </div>
  );
}

/** A badge's 3 levels side by side, like a Draft League box: what each level asks for and its rewards. */
function BadgeDetail({ badge, data }: { badge: SpecialBadge; data: DataBundle }) {
  const t = useT();
  const title = text(badge.title);
  return (
    <article className="panel draft-league badge-detail reveal" aria-labelledby="badge-title">
      <div className="badge-detail-head">
        {badge.image && <img src={badgeImgUrl(badge.image)} alt="" width={120} height={120} onError={hideOnError} />}
        <div>
          <h2 id="badge-title" className="draft-league-name">{title}</h2>
          <p className="badge-detail-desc">{text(badge.desc)}</p>
          <EventTag badge={badge} />
        </div>
      </div>
      <ol className="badge-levels" aria-label={t('badges.levelsLabel', { name: title })}>
        {badge.levels.map((level, i) => (
          <li key={i} className={`badge-level l${i + 1}`}>
            <p className="badge-level-head"><span className="badge-level-n">{i + 1}</span>{t('badges.level', { n: i + 1 })}</p>
            {level.desc && <p className="badge-level-desc">{text(level.desc)}</p>}
            <RewardList title={t('badges.rewards', { n: i + 1 })} rewards={level.rewards} data={data} compact />
          </li>
        ))}
      </ol>
    </article>
  );
}

/**
 * "Special Badges" (user's decision 11-12-2026): the game's challenges that give rewards (Badges > SPECIAL), 4 per row in
 * the game's order. A badge opens its 3 levels. Informative only: nothing is computed.
 */
export function BadgesPage({ data }: { data: DataBundle }) {
  const t = useT();
  const badges = data.specialBadges ?? [];
  const [open, setOpen] = useState<SpecialBadge | null>(null);
  const show = useCallback((b: SpecialBadge | null) => { setOpen(b); scrollMainTop(); }, []);
  const rootRef = useRef<HTMLElement>(null);
  const askingToLeave = useEscapeBack(open !== null, () => show(null), rootRef);

  return (
    <section ref={rootRef} className="draft-page badges-page" aria-labelledby="badges-title">
      <header className="draft-head reveal">
        <p className="draft-kicker">{t('badges.kicker')}</p>
        <h1 id="badges-title" className="draft-title">{t('badges.title')}</h1>
        {!open && <p className="draft-sub">{t('badges.sub')}</p>}
      </header>
      {open ? (
        <>
          <BackHeader backLabel={t('badges.title')} onBack={() => show(null)} notice={askingToLeave ? unsavedEscapeNotice() : null} />
          <BadgeDetail badge={open} data={data} />
        </>
      ) : badges.length === 0 ? (
        <p className="panel draft-empty">{t('badges.empty')}</p>
      ) : (
        <ul className="sbcb-grid">
          {badges.map((b) => <li key={`${b.order}-${b.id}`}><BadgeTile badge={b} onOpen={show} /></li>)}
        </ul>
      )}
    </section>
  );
}
