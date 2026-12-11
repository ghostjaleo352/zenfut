import { useCallback, useMemo, useRef, useState } from 'react';
import { BackHeader, unsavedEscapeNotice } from '../components/BackHeader';
import { scrollMainTop } from '../components/MobileBack';
import type { DataBundle, DraftCup, Player } from '../data/types';
import { useEscapeBack } from '../hooks/useEscapeBack';
import { buildIndex, type IndexedPlayer } from '../lib/cards/playerFilters';
import { cupCard } from '../lib/draft/draftCups';
import { cupPreview, leaguePreview } from '../lib/draft/draftHome';
import { Rich } from '../lib/i18n/Rich';
import { useT } from '../lib/i18n/useT';
import { draftLeagueView } from '../lib/objectives/draftView';
import { DraftCupDetail, DraftCupGrid } from './draft/DraftCups';
import { DraftHome, type DraftPlace } from './draft/DraftHome';
import { DraftLeagues } from './draft/DraftLeagues';
import { PlayerDetail } from './players/PlayerDetail';
import '../styles/players.css';
import '../styles/draft.css';
import '../styles/sbcBrowse.css';
import '../styles/sbcs.css';

interface Place { view: DraftPlace | null; cup: string | null }
const HOME: Place = { view: null, cup: null };

/**
 * "Draft": a first screen with two boxes like the SBC home (user's decision 11-12-2026), Ligas (the Draft Leagues mode:
 * 3 cards per league for winning it 1, 2 and 3 times) and Copas (the game's Draft Cups, informative: boost and rewards).
 */
export function DraftPage({ data }: { data: DataBundle }) {
  const t = useT();
  const [place, setPlace] = useState<Place>(HOME);
  const go = useCallback((next: Place) => { setPlace(next); scrollMainTop(); }, []);
  const leagueCards = useMemo(
    () => leaguePreview((data.draft?.leagues ?? []).map((l) => draftLeagueView(l, data.byId))), [data.draft, data.byId],
  );
  const cups = useMemo(() => data.draftCups ?? [], [data.draftCups]);
  const cupRewards = useMemo(() => cupPreview(cups), [cups]);
  const cup = cups.find((c) => c.id === place.cup) ?? null;

  // A cup's card opens its full sheet.
  const cupIndex = useMemo(() => {
    const cards = cups.flatMap((c) => cupCard(c, data.byId) ?? []);
    return new Map(buildIndex(cards, data.lookups).map((e) => [e.p.id, e]));
  }, [cups, data.byId, data.lookups]);
  const [sheet, setSheet] = useState<IndexedPlayer | null>(null);
  const openCard = useCallback((p: Player) => setSheet(cupIndex.get(p.id) ?? null), [cupIndex]);

  const back = useCallback(() => go(place.cup ? { ...place, cup: null } : HOME), [go, place]);
  const rootRef = useRef<HTMLElement>(null);
  const askingToLeave = useEscapeBack(place.view !== null, back, rootRef);
  const notice = askingToLeave ? unsavedEscapeNotice() : null;

  let body;
  let sub = null;
  if (place.view === 'leagues') {
    sub = <Rich k="draft.leaguesSub" />;
    body = <><BackHeader backLabel={t('draft.title')} title={t('draft.home.leagues')} onBack={back} notice={notice} /><DraftLeagues data={data} /></>;
  } else if (place.view === 'cups' && cup) {
    body = <><BackHeader backLabel={t('draft.home.cups')} title={cup.name} onBack={back} notice={notice} /><DraftCupDetail cup={cup} data={data} onOpenCard={openCard} /></>;
  } else if (place.view === 'cups') {
    sub = t('draft.cupsSub');
    body = (
      <>
        <BackHeader backLabel={t('draft.title')} title={t('draft.home.cups')} onBack={back} notice={notice} />
        <DraftCupGrid data={data} onOpen={(c: DraftCup) => go({ view: 'cups', cup: c.id })} />
      </>
    );
  } else {
    body = <DraftHome data={data} leagueCards={leagueCards} cupRewards={cupRewards} onOpen={(view) => go({ view, cup: null })} />;
  }

  return (
    <section ref={rootRef} className="draft-page" aria-labelledby="draft-title">
      <header className="draft-head reveal">
        <p className="draft-kicker">{t('draft.kicker')}</p>
        <h1 id="draft-title" className="draft-title">{t('draft.title')}</h1>
        {sub && <p className="draft-sub">{sub}</p>}
      </header>
      {body}
      {sheet && <PlayerDetail entry={sheet} cardStyle={data.cardStyles[sheet.p.cardBg]} onClose={() => setSheet(null)} />}
    </section>
  );
}
