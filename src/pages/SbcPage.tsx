import { useCallback, useMemo, useState } from 'react';
import type { DataBundle } from '../data/types';
import { BackHeader } from '../components/BackHeader';
import { scrollMainTop } from '../components/MobileBack';
import { useEscapeBack } from '../hooks/useEscapeBack';
import { buildSections, filterSections } from '../lib/sbc/sbcList';
import { apartadoItems, isNewSeen, newestFirst, sbcItems, type BrowseItem } from '../lib/sbc/sbcBrowse';
import { buildApartados, type ApartadoKey } from '../lib/sbc/sbcSections';
import { SbcDetail } from './sbcs/SbcDetail';
import { SbcHome } from './sbcs/SbcHome';
import { SbcTileGrid } from './sbcs/SbcTile';
import { useSbcSolver } from './sbcs/useSbcSolver';
import { useT } from '../lib/i18n/useT';
import '../styles/generator.css';
import '../styles/generatorResults.css';
import '../styles/sbcs.css';
import '../styles/sbcBrowse.css';
import '../styles/evoTiles.css';

/** Where the browser is: the four apartados, one apartado's groups, one group's SBCs, or one SBC. */
interface Place { apt: ApartadoKey | null; group: string | null; sbc: number | null; fromSearch?: boolean }
const HOME: Place = { apt: null, group: null, sbc: null };

/**
 * Apartado 3: every SBC of the game. No folding lists (user's decision 08-12-2026): the four apartados as boxes, then
 * the groups / SBCs as tiles (4 per row, newest first, red NEW for 2 days), then the SBC with its solution. A back
 * button (and Escape) goes up one level at any time.
 */
export function SbcPage({ data, active }: { data: DataBundle; active: boolean }) {
  const t = useT();
  const sections = useMemo(() => buildSections(data.sbcs), [data.sbcs]);
  const apartados = useMemo(() => buildApartados(sections), [sections]);
  const total = useMemo(() => sections.reduce((n, s) => n + s.sbcs.length, 0), [sections]);
  const [place, setPlace] = useState<Place>(HOME);
  const [query, setQuery] = useState('');
  const [now] = useState(() => Date.now());
  const go = useCallback((next: Place) => { setPlace(next); scrollMainTop(); }, []);

  const apartado = apartados.find((a) => a.key === place.apt) ?? null;
  const section = sections.find((s) => s.key === place.group) ?? null;
  const sbc = section?.sbcs.find((s) => s.id === place.sbc) ?? null;
  // The page stays mounted while hidden; it only starts solving while it is on screen.
  const state = useSbcSolver(data, sbc, active);

  const isNew = useCallback((it: BrowseItem) => isNewSeen(data.firstSeen, it.seenKey, now), [data.firstSeen, now]);
  const open = useCallback((it: BrowseItem) => {
    if (it.sbc) go({ ...place, group: it.section.key, sbc: it.sbc.id });
    else if (it.section.sbcs.length === 1) go({ ...place, group: it.section.key, sbc: it.section.sbcs[0].id });
    else go({ ...place, group: it.section.key, sbc: null });
  }, [go, place]);

  const back = useCallback(() => {
    if (place.sbc !== null && place.fromSearch) go(HOME);
    else if (place.sbc !== null && section && !section.group) go({ ...place, group: null, sbc: null }); // a loose SBC
    else if (place.sbc !== null && section && section.sbcs.length > 1) go({ ...place, sbc: null });
    else if (place.group !== null || place.sbc !== null) go({ ...place, group: null, sbc: null });
    else go(HOME);
  }, [go, place, section]);
  useEscapeBack(place.apt !== null || place.sbc !== null, back);

  const searching = query.trim() !== '';
  const found = useMemo(() => (searching
    ? newestFirst(filterSections(sections, query).flatMap((s) => sbcItems(s, data.firstSeen)), data.firstSeen)
    : []), [searching, sections, query, data.firstSeen]);

  let body;
  if (sbc && section) {
    const backLabel = place.fromSearch ? 'SBCs' : section.group && section.sbcs.length > 1 ? section.title : apartado?.title ?? 'SBCs';
    body = (
      <>
        <BackHeader backLabel={backLabel} onBack={back} />
        <SbcDetail key={sbc.id} sbc={sbc} section={section} data={data} state={state} />
      </>
    );
  } else if (section) {
    body = (
      <>
        <BackHeader backLabel={apartado?.title ?? 'SBCs'} title={section.title} onBack={back} />
        <SbcTileGrid items={sbcItems(section, data.firstSeen)} data={data} isNew={isNew} onOpen={open} empty={t('sbc.browse.groupEmpty')} />
      </>
    );
  } else if (apartado) {
    body = (
      <>
        <BackHeader backLabel="SBCs" title={apartado.title} onBack={back} />
        <SbcTileGrid items={newestFirst(apartadoItems(apartado), data.firstSeen)} data={data} isNew={isNew} onOpen={open} empty={t('sbc.browse.apartadoEmpty')} />
      </>
    );
  } else {
    body = (
      <>
        <div className="sbc-search sbcb-search reveal">
          <input type="search" value={query} placeholder={t('sbc.list.searchPlaceholder')} aria-label={t('sbc.list.searchLabel')} onChange={(e) => setQuery(e.target.value)} />
          <span className="sbc-count" aria-live="polite">{searching ? t('sbc.list.shown', { shown: found.length, total }) : t('sbc.list.total', { n: total })}</span>
        </div>
        {searching
          ? <SbcTileGrid items={found} data={data} isNew={isNew} onOpen={(it) => go({ apt: null, group: it.section.key, sbc: it.sbc?.id ?? null, fromSearch: true })} empty={t('sbc.list.none', { query })} />
          : <SbcHome apartados={apartados} data={data} now={now} onOpen={(key) => go({ apt: key, group: null, sbc: null })} />}
      </>
    );
  }

  return (
    <section className="sbc-page sbcb-page">
      <header className="gen-head reveal">
        <h1 className="page-title">{t('sbc.title')}</h1>
        <p className="gen-sub">{t('sbc.sub', { n: total })}</p>
      </header>
      {body}
    </section>
  );
}
