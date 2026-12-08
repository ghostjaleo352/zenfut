import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuroraArrive } from '../../components/AuroraArrive';
import { BackHeader, UNSAVED_ESCAPE_NOTICE } from '../../components/BackHeader';
import { scrollMainTop } from '../../components/MobileBack';
import { DotsLoader } from '../../components/popart/PopLoaders';
import '../../styles/popart.css';
import type { DataBundle } from '../../data/types';
import type { FatalMode } from '../../engine/fatal';
import { FATAL_MODES } from '../../engine/fatalSquads';
import { useEscapeBack } from '../../hooks/useEscapeBack';
import { uploadSquads } from '../../lib/squads/squadsCloud';
import { BestPlantillaView } from './BestPlantilla';
import { bestKeyFor, useBestShown } from './bestTracker';
import { FatalGrid } from './FatalGrid';
import '../../styles/evoTiles.css';
import '../../styles/best.css';

interface Props { data: DataBundle }
interface Open { mode: FatalMode; index: number }

const NO_MINE: readonly boolean[] = [];
const MODE_TITLE: Record<FatalMode, string> = { sim: 'Fatal Sim', myclub: 'My Club' };

/**
 * "Best": the best squad possible for each of the week's 14 plantillas (7 Sim + 7 My Club) with every card of the game and
 * LTM at their max (no evos). Computed ahead of time (data/fatal_best.json), never here, and it ignores the user's cards.
 * Only a complete set is shown: while a new day's set is computed the previous one stays (the page header says so).
 * A tile opens a read-only detail.
 */
export function BestGenerator({ data }: Props) {
  const key = useMemo(() => bestKeyFor(data), [data]);
  const shown = useBestShown();
  const complete = shown?.complete ?? null;
  // Desktop: this data's Best, once it exists, also goes to the cloud (the phone may not have it yet; the main process throttles).
  useEffect(() => {
    if (complete) uploadSquads('best', key, complete, false);
  }, [complete, key]);
  const [open, setOpen] = useState<Open | null>(null);
  const show = useCallback((mode: FatalMode, index: number) => { setOpen({ mode, index }); scrollMainTop(); }, []);
  const close = useCallback(() => { setOpen(null); scrollMainTop(); }, []);
  const detailRef = useRef<HTMLDivElement>(null);
  const askingToLeave = useEscapeBack(open !== null, close, detailRef);

  const squads = shown?.squads ?? null;
  const tags = shown?.tags ?? null;
  if (open && squads && tags) {
    const plantilla = data.fatal[open.mode].plantillas[open.index];
    const result = squads[open.mode][open.index];
    if (plantilla && result) {
      return (
        <AuroraArrive className="evo-detail" rootRef={detailRef}>
          <BackHeader backLabel="Best" onBack={close} notice={askingToLeave ? UNSAVED_ESCAPE_NOTICE : null} />
          <BestPlantillaView
            key={`${open.mode}:${open.index}`} result={result} plantilla={plantilla} mode={open.mode} week={data.fatal[open.mode].week}
            data={data} tags={tags[open.mode][open.index]}
          />
        </AuroraArrive>
      );
    }
  }
  return (
    <>
      <p className="best-intro">
        Las mejores plantillas posibles con todas las cartas del juego y las LTM a su media máxima (sin evos).
        No tienen en cuenta tus cartas.
      </p>
      {shown?.status === 'old' && (
        <p className="fg-status warn best-note" role="status">
          Son las del día anterior: las nuevas se están calculando y aparecerán todas a la vez cuando estén listas.
        </p>
      )}
      {shown?.status === 'missing' && (
        <div className="gen-empty panel" role="status">
          <DotsLoader size={88} />
          <h2 className="gen-h2">Calculando las plantillas Best de esta semana</h2>
          <p>Aparecerán todas a la vez cuando estén listas. Arriba a la derecha ves cuánto falta.</p>
        </div>
      )}
      {squads && (
        // Sim and My Club side by side: both banners on top at the same size, each preview right under its banner.
        <div className="best-pair">
          {FATAL_MODES.map((mode) => (
            <section key={mode} className="best-section" aria-labelledby={`best-${mode}`}>
              <h2 id={`best-${mode}`} className="sr-only">{MODE_TITLE[mode]}: {data.fatal[mode].plantillas.length} plantillas</h2>
              <FatalGrid mode={mode} squads={squads} mine={NO_MINE} data={data} onOpen={(index) => show(mode, index)} scope="best" />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
