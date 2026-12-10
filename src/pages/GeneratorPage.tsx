import { useCallback, useMemo, useState } from 'react';
import { BreathLoader } from '../components/BreathLoader';
import type { DataBundle } from '../data/types';
import type { FatalMode } from '../engine/fatal';
import { FATAL_MODES } from '../engine/fatalSquads';
import type { Player } from '../data/types';
import { buildInput, DEFAULT_FORM, pickFormation, type GeneratorFormState } from '../lib/generator/generatorForm';
import { buildLockIndex, splitByRange } from '../lib/generator/lockedPlayers';
import { useMissingCards } from '../lib/generator/missingCards';
import { ratedLtmCards, type LtmRatings } from '../lib/cards/ltmRatings';
import { PillTabs, pillPanelId, pillTabId, type PillTab } from '../components/PillTabs';
import { BestGenerator } from './generator/BestGenerator';
import { ObjectivesGenerator } from './generator/ObjectivesGenerator';
import { FatalGenerator } from './generator/FatalGenerator';
import { FATAL_MODE_INFO } from './generator/fatalText';
import { GeneratorForm } from './generator/GeneratorForm';
import { MissingCardsTab } from './generator/MissingCardsTab';
import { ResultsPanel } from './generator/ResultsPanel';
import { useGenerator } from './generator/useGenerator';
import { RecalcBadge, bestRecalc, fatalRecalc, useNow, type RecalcInfo } from './generator/RecalcBadge';
import { useBestShown } from './generator/bestTracker';
import { useFatalSquads } from './generator/fatalSquadsService';
import { buildFilterOptions } from './players/filterOptions';
import '../styles/generator.css';
import '../styles/generatorResults.css';
import '../styles/myClubGuide.css';
import '../styles/sbcs.css';
import '../styles/tabs.css';
import '../styles/fatalGenerator.css';
import '../styles/packs.css';
import '../styles/evoTiles.css';
import { useT } from '../lib/i18n/useT';
import { Rich } from '../lib/i18n/Rich';
import { engineLabel } from '../lib/generator/engineText';

interface Props {
  data: DataBundle;
  /** Saved on the LTM page: LTM cards enter the user's pool at these ratings. */
  ltmRatings: LtmRatings;
  /** The user's evolved cards (Evos page): added to the pool, their originals stay. */
  evoCards: readonly Player[];
}

type Tab = FatalMode | 'best' | 'objectives' | 'advanced' | 'missing';

const TAB_PREFIX = 'gen';

/** Apartado 2: the best Fatal squad per team-average cap (automatic), plus an advanced creator (formation + locks). */
export function GeneratorPage({ data, ltmRatings, evoCards }: Props) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('best');
  const [form, setForm] = useState<GeneratorFormState>(DEFAULT_FORM);
  const options = useMemo(() => buildFilterOptions(data.lookups), [data.lookups]);
  const ltmCards = useMemo(() => ratedLtmCards(data.ltm, data.byId, ltmRatings), [data.ltm, data.byId, ltmRatings]);
  // Cards as the user owns them (LTM at the saved rating): what the mini search shows and what gets locked.
  const ownCards = useMemo(() => {
    const ltmById = new Map(ltmCards.map((p) => [p.id, p]));
    return [...data.players.map((p) => ltmById.get(p.id) ?? p), ...evoCards];
  }, [data.players, ltmCards, evoCards]);
  const lockIndex = useMemo(() => buildLockIndex(ownCards), [ownCards]);
  const lockedCards = useMemo(() => {
    const byId = new Map(ownCards.map((p) => [p.id, p]));
    return form.locked.flatMap((id) => byId.get(id) ?? []);
  }, [ownCards, form.locked]);
  const lockedSplit = useMemo(() => splitByRange(lockedCards, form.ovr), [lockedCards, form.ovr]);
  const missing = useMissingCards();
  const generator = useGenerator(data);
  const { status, progress, outcome, error, run, cancel } = generator;

  const patch = useCallback((change: Partial<GeneratorFormState>) => setForm((f) => ({ ...f, ...change })), []);
  const handleRun = useCallback(
    () => run(buildInput(
      form, pickFormation(data.formations, form.formationName), ltmCards, lockedSplit.active.filter((p) => !missing.set.has(p.id)),
      evoCards, missing.ids,
    )),
    [run, form, data.formations, ltmCards, lockedSplit.active, evoCards, missing.ids, missing.set],
  );

  const tabs: readonly PillTab<Tab>[] = [
    { id: 'best', label: t('generator.tabs.best') },
    ...FATAL_MODES.map((mode) => ({ id: mode, label: t('generator.tabs.mode', { label: FATAL_MODE_INFO[mode].label, n: data.fatal[mode].plantillas.length }) })),
    { id: 'objectives', label: t('generator.tabs.objectives') },
    { id: 'advanced', label: t('generator.tabs.advanced') },
    { id: 'missing', label: t('generator.tabs.missing', { n: missing.ids.length }) },
  ];

  // Top-right notice while a new day's squads are recalculated (Best first, then the Fatal ones that start from it).
  const now = useNow();
  const bestShown = useBestShown();
  const fatalState = useFatalSquads();
  let recalc: RecalcInfo | null = null;
  if (tab === 'best') recalc = bestRecalc(bestShown, now);
  else if (tab === 'sim' || tab === 'myclub') recalc = fatalRecalc(fatalState, now);

  const running = status === 'running';
  let results;
  if (outcome) results = <ResultsPanel key={outcome.runId} outcome={outcome} data={data} stale={running} />;
  else if (running) {
    results = (
      <div className="gen-empty panel" role="status">
        <BreathLoader />
        <p>{t('generator.phase', { phase: engineLabel(progress.phase) })}</p>
      </div>
    );
  } else {
    results = (
      <div className="gen-empty panel">
        <h2 className="gen-h2">{t('generator.emptyTitle')}</h2>
        <p><Rich k="generator.emptyText" /></p>
      </div>
    );
  }

  return (
    <section className="gen-page sbc-page">
      <header className="gen-head reveal">
        <h1 className="page-title">{t('generator.title')}</h1>
        <p className="gen-sub">{t('generator.sub')}</p>
        {recalc && <RecalcBadge info={recalc} />}
      </header>

      <PillTabs idPrefix={TAB_PREFIX} ariaLabel={t('generator.tabsLabel')} tabs={tabs} active={tab} onSelect={setTab} />

      <div key={tab} role="tabpanel" id={pillPanelId(TAB_PREFIX, tab)} aria-labelledby={pillTabId(TAB_PREFIX, tab)} className="gen-panel">
      {tab === 'missing' ? (
        <MissingCardsTab data={data} />
      ) : tab === 'best' ? (
        <BestGenerator data={data} />
      ) : tab === 'objectives' ? (
        <ObjectivesGenerator data={data} evoCards={evoCards} />
      ) : tab !== 'advanced' ? (
        <FatalGenerator key={tab} mode={tab} data={data} ltmRatings={ltmRatings} evoCards={evoCards} />
      ) : (
        <div className="gen-layout">
          <GeneratorForm
            className="reveal" form={form} formations={data.formations} options={options} ltmCards={ltmCards}
            lock={{ index: lockIndex, locked: lockedCards, outside: lockedSplit.outside, lookups: data.lookups }}
            run={{ status, progress, error, cancel }} onPatch={patch} onRun={handleRun}
          />
          <div className="gen-results reveal">{results}</div>
        </div>
      )}
      </div>
    </section>
  );
}
