import { useCallback, useMemo, useRef, useState } from 'react';
import { AuroraArrive } from '../../components/AuroraArrive';
import { BackHeader, unsavedEscapeNotice } from '../../components/BackHeader';
import { Card } from '../../components/Card';
import { scrollMainTop } from '../../components/MobileBack';
import { DotsLoader } from '../../components/popart/PopLoaders';
import type { DataBundle, ObjectiveGroup, ObjectiveTask, Player } from '../../data/types';
import { fromEntry, type CardLookup } from '../../engine/fatalSquads';
import { ltmCardsForCap } from '../../engine/ltm';
import { targetKey, type ObjectiveCandidate, type ObjectiveTarget } from '../../engine/objectiveSquads';
import { useEscapeBack } from '../../hooks/useEscapeBack';
import { useT } from '../../lib/i18n/useT';
import { groupRewardCard } from '../../lib/objectives/objectives';
import { taskSentence } from '../../lib/objectives/objectiveText';
import { BestPlantillaView } from './BestPlantilla';
import { capLabel, FATAL_MODE_INFO } from './fatalText';
import { useObjectiveSquads, type ObjectiveSquadsState } from './objectiveSquadsService';
import '../../styles/sbcBrowse.css';
import '../../styles/best.css';
import '../../styles/objectiveSquads.css';

interface Props { data: DataBundle; evoCards: readonly Player[] }

const TILE_CARD_WIDTH = 124;
const NO_TAGS = new Map();

interface Row { target: ObjectiveTarget; group: ObjectiveGroup; task: ObjectiveTask; result: ObjectiveCandidate | null | undefined }

function rowsOf(data: DataBundle, state: ObjectiveSquadsState): Row[] {
  return state.targets.flatMap((target) => {
    const group = data.objectives.groups.find((g) => g.id === target.groupId);
    const task = group?.tasks.find((tk) => tk.id === target.taskId);
    return group && task ? [{ target, group, task, result: state.results[targetKey(target)] }] : [];
  });
}

/** Where the squad's cards are found: the user's LTM cards as they play under the cap, their evolved cards, the game cards. */
function lookupFor(data: DataBundle, state: ObjectiveSquadsState, cap: number, evoCards: readonly Player[]): CardLookup {
  const own = new Map([...(state.ltm ? ltmCardsForCap(state.ltm.ltm, data.byId, state.ltm.ratings, cap) : []), ...evoCards].map((p) => [p.id, p]));
  return { get: (id) => own.get(id) ?? data.byId.get(id) };
}

/** One objective: the reward card it belongs to, the objective as the title, the plantilla (cap) it is played on. */
function ObjectiveTile({ row, data, onOpen }: { row: Row; data: DataBundle; onOpen: () => void }) {
  const t = useT();
  const { target, group, task, result } = row;
  const card = groupRewardCard(group, data.byId);
  const sentence = taskSentence(task, data.lookups);
  const plantilla = result?.entry ? data.fatal[target.mode].plantillas[result.index] : null;
  return (
    <div className={`sbcb-tile obj-sq-tile${result === null ? ' none' : ''}`} aria-busy={result === undefined}>
      {plantilla && <button type="button" className="sbcb-hit" aria-label={t('generator.objectives.open', { name: sentence })} onClick={onOpen} />}
      <header className="sbcb-tile-head">
        <span className="obj-sq-mode">{FATAL_MODE_INFO[target.mode].tag}</span>
        <h3 className="sbcb-tile-name obj-sq-title">{sentence}</h3>
      </header>
      <div className="sbcb-tile-art">
        {card && <Card player={card} style={data.cardStyles[card.cardBg]} width={TILE_CARD_WIDTH} interactive={false} />}
      </div>
      <p className="sbcb-tile-reward">{t('generator.objectives.forCard', { name: group.name })}</p>
      <ul className="sbcb-tile-meta">
        {plantilla && result?.entry && (
          <>
            <li className="obj-sq-cap">{`${FATAL_MODE_INFO[target.mode].label} · ${capLabel(plantilla.cap)}`}</li>
            <li>{t('generator.objectives.squad', { rating: result.entry.rating, n: result.count })}</li>
          </>
        )}
        {result === undefined && <li className="obj-sq-wait"><DotsLoader size={22} /> {t('generator.objectives.generating')}</li>}
        {result === null && <li>{t('generator.objectives.impossible')}</li>}
      </ul>
    </div>
  );
}

/**
 * "Objetivos": one squad per Fatal Sim / My Club objective of the week, on the plantilla where it is the most doable with
 * the user's cards (see engine/objectiveSquads.ts). Computed last, after Best and the user's Fatal squads.
 */
export function ObjectivesGenerator({ data, evoCards }: Props) {
  const t = useT();
  const state = useObjectiveSquads();
  const rows = useMemo(() => rowsOf(data, state), [data, state]);
  const [open, setOpen] = useState<string | null>(null);
  const show = useCallback((key: string) => { setOpen(key); scrollMainTop(); }, []);
  const close = useCallback(() => { setOpen(null); scrollMainTop(); }, []);
  const detailRef = useRef<HTMLDivElement>(null);
  const askingToLeave = useEscapeBack(open !== null, close, detailRef);

  const chosen = open ? rows.find((r) => targetKey(r.target) === open) : undefined;
  if (chosen?.result?.entry) {
    const { target, task, result } = chosen;
    const plantilla = data.fatal[target.mode].plantillas[result.index];
    const squad = plantilla && result.entry ? fromEntry(result.entry, lookupFor(data, state, plantilla.cap, evoCards), data.formations) : null;
    if (plantilla && squad) {
      return (
        <AuroraArrive className="evo-detail" rootRef={detailRef}>
          <BackHeader backLabel={t('generator.tabs.objectives')} onBack={close} notice={askingToLeave ? unsavedEscapeNotice() : null} />
          <p className="obj-sq-goal panel">
            <b>{t('generator.objectives.goal')}</b> {taskSentence(task, data.lookups)} · {chosen.group.name}
          </p>
          <BestPlantillaView
            key={open} result={squad} plantilla={plantilla} mode={target.mode} week={data.fatal[target.mode].week} data={data} tags={NO_TAGS}
          />
        </AuroraArrive>
      );
    }
  }

  return (
    <>
      <p className="best-intro">{t('generator.objectives.intro')}</p>
      {state.status === 'waiting' && <p className="fg-status best-note" role="status">{t('generator.objectives.waiting')}</p>}
      {state.status === 'computing' && (
        <p className="fg-status best-note" role="status">{t('generator.objectives.progress', { done: state.progress.done, total: state.progress.total })}</p>
      )}
      {state.status === 'error' && <p className="fg-status warn best-note" role="alert">{t('generator.objectives.error', { message: state.error ?? '' })}</p>}
      {rows.length === 0 ? (
        <p className="sbc-empty panel">{t('generator.objectives.empty')}</p>
      ) : (
        <ul className="sbcb-grid">
          {rows.map((row) => {
            const key = targetKey(row.target);
            return <li key={key}><ObjectiveTile row={row} data={data} onOpen={() => show(key)} /></li>;
          })}
        </ul>
      )}
    </>
  );
}
