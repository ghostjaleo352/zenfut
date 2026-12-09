import { useMemo } from 'react';
import { BreathLoader } from '../../components/BreathLoader';
import { Card } from '../../components/Card';
import { ChemBreakdown } from '../../components/ChemBreakdown';
import { Pitch } from '../../components/Pitch';
import type { DataBundle, Lookups, Sbc } from '../../data/types';
import { computeChemistry, MAX_TEAM_CHEM, type PlayerChem } from '../../engine/chemistry';
import { isSpecialCard } from '../../engine/sbcConditions';
import { isFreeExchange } from '../../engine/sbcModel';
import type { SbcSolution, SbcSolveResult, SolutionKind } from '../../engine/sbcSolver';
import { conditionText, targetText } from '../../lib/sbc/sbcText';
import type { SolveState } from './useSbcSolver';
import { useT } from '../../lib/i18n/useT';
import { t, tn } from '../../lib/i18n';
import { Rich } from '../../lib/i18n/Rich';
import { poolLabel, solverMessageLabel } from '../../lib/sbc/solverText';

const DIAMONDS = [1, 2, 3] as const;
const LIST_CARD_WIDTH = 150;
const FULL_SQUAD = 11;

function ChemChip({ chem }: { chem: PlayerChem }) {
  const t = useT();
  const oop = chem.reason === 'out-of-position';
  const label = oop ? t('sbc.solution.oop') : t('sbc.solution.chem', { chem: chem.chem });
  return (
    <div className={`gen-chips${oop ? ' sbc-oop' : ''}`} role="img" aria-label={label} title={label}>
      <span className="gen-diamonds" aria-hidden="true">{DIAMONDS.map((n) => <i key={n} className={n <= chem.chem ? 'on' : ''} />)}</span>
      {oop && <span aria-hidden="true">{t('sbc.solution.oopShort')}</span>}
    </div>
  );
}

/** Name of each kind of option, in the interface language. */
const optionName = (kind: SolutionKind): string => t(`sbc.solution.options.${kind}.name`);

function optionNote(solution: SbcSolution, asksRating: boolean): string {
  const reuse = solution.reused > 0 ? tn('sbc.solution.reuse', solution.reused) : '';
  const rules = asksRating ? `${t('sbc.solution.specialRule')} ${t('sbc.solution.ratingRule')}` : t('sbc.solution.specialRule');
  return t('sbc.solution.note', { help: t(`sbc.solution.options.${solution.kind}.help`), pool: poolLabel(solution.pool), rules, reuse });
}

interface OptionTabsProps { solutions: readonly SbcSolution[]; selected: number; isPitch: boolean; onSelect: (i: number) => void }

function OptionTabs({ solutions, selected, isPitch, onSelect }: OptionTabsProps) {
  const t = useT();
  return (
    <div className="gen-options sbc-options" role="group" aria-label={t('sbc.solution.optionsLabel')}>
      {solutions.map((s, i) => (
        <button key={i} type="button" className={`gen-option${i === selected ? ' on' : ''}`} aria-pressed={i === selected} onClick={() => onSelect(i)}>
          <span className="gen-option-name">{optionName(s.kind)}</span>
          <span className="gen-option-win">{s.rating}</span>
          <span className="gen-option-sub">{isPitch ? t('sbc.solution.chemSub', { n: s.chemistry }) : s.players.map((p) => p.name).join(', ')}</span>
        </button>
      ))}
    </div>
  );
}

function SolutionStats({ solution, chemTarget }: { solution: SbcSolution; chemTarget: number }) {
  const t = useT();
  const specials = solution.players.filter(isSpecialCard).length;
  const ratings = solution.players.map((p) => p.rating);
  return (
    <dl className="sbc-stats">
      <div className="gen-stat"><dt className="gen-stat-label">{t('sbc.solution.teamRating')}</dt><dd className="gen-stat-num ok">{solution.rating}</dd></div>
      <div className="gen-stat">
        <dt className="gen-stat-label">{t('sbc.solution.chemistry')}</dt>
        <dd className={`gen-stat-num${solution.chemistry >= chemTarget ? ' ok' : ' warn'}`}>{solution.chemistry}<small>/{MAX_TEAM_CHEM}</small></dd>
      </div>
      <div className="gen-stat"><dt className="gen-stat-label">{t('sbc.solution.specials')}</dt><dd className="gen-stat-num">{specials}</dd></div>
      <div className="gen-stat">
        <dt className="gen-stat-label">{t('sbc.solution.highLow')}</dt>
        <dd className="gen-stat-num">{Math.max(...ratings)}<small>/ {Math.min(...ratings)}</small></dd>
      </div>
    </dl>
  );
}

function ChemLegend() {
  useT();
  return (
    <p className="gen-legend sbc-legend">
      <i className="gen-diamonds"><i className="on" /><i className="on" /><i /></i> <Rich k="sbc.solution.legend" />
    </p>
  );
}

function Solving({ fraction }: { fraction: number }) {
  const t = useT();
  const pct = Math.round(fraction * 100);
  return (
    <div className="gen-empty panel sbc-solving">
      <BreathLoader />
      <p role="status">{t('sbc.solution.solving')}</p>
      <div className="sbc-progress" role="progressbar" aria-label={t('sbc.solution.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function NoSolution({ result, lookups }: { result: SbcSolveResult; lookups: Lookups }) {
  const t = useT();
  return (
    <div className="gen-warning panel" role="alert">
      <h2 className="gen-h2">{t('sbc.solution.noSolution')}</h2>
      <p>{solverMessageLabel(result.message)}</p>
      {result.unmet.length > 0 && (
        <ul className="sbc-unmet">
          {result.unmet.map((g, i) => (
            <li key={i}>{t('sbc.solution.unmet', { label: conditionText(g.cond, lookups).label, target: targetText(g.cond).toLowerCase(), value: Math.floor(g.value) })}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Props { sbc: Sbc; state: SolveState | null; data: DataBundle; selected: number; onSelect: (i: number) => void }

/** Stable empty value so the chemistry memo below does not recompute on every render. */
const NO_SLOTS: string[] = [];

/** Solver status, then the selected solution: option tabs, pitch (11 cards) or card list, and chemistry breakdown. */
export function SolutionView({ sbc, state, data, selected, onSelect }: Props) {
  const t = useT();
  const solution = state?.status === 'done' ? state.result.solutions[selected] ?? null : null;
  const slots = state?.status === 'done' ? state.result.slots : NO_SLOTS;
  const chem = useMemo(() => (solution ? computeChemistry(slots, solution.players) : null), [solution, slots]);

  if (!state || state.status === 'solving') return <Solving fraction={state?.status === 'solving' ? state.fraction : 0} />;
  if (state.status === 'error') {
    return <div className="gen-warning panel" role="alert"><h2 className="gen-h2">{t('sbc.solution.error')}</h2><p>{state.message}</p></div>;
  }
  if (!solution || !chem) return <NoSolution result={state.result} lookups={data.lookups} />;

  const chemTarget = sbc.conditions.find((c) => c.type === 'chemistry')?.value ?? 0;
  const isPitch = slots.length === FULL_SQUAD;
  return (
    <div className="gen-result sbc-solution">
      {isFreeExchange(sbc) && <p className="gen-note">{t('sbc.solution.anyCard')}</p>}
      <OptionTabs solutions={state.result.solutions} selected={selected} isPitch={isPitch} onSelect={onSelect} />
      {isPitch && <SolutionStats solution={solution} chemTarget={chemTarget} />}
      <details className="sbc-order">
        <summary>{t('sbc.solution.how')}</summary>
        <p>{optionNote(solution, sbc.conditions.some((c) => c.type === 'rating'))}</p>
      </details>
      {isPitch ? (
        <div className="sbc-pitch">
          <Pitch
            slots={slots} squad={solution.players} cardStyles={data.cardStyles} animateKey={`${sbc.id}:${selected}`}
            renderChips={(i) => <ChemChip chem={chem.players[i]} />}
          />
          <ChemLegend />
        </div>
      ) : (
        <ul className="sbc-card-list" aria-label={t('sbc.solution.cardsLabel')}>
          {solution.players.map((p) => <li key={p.id}><Card player={p} style={data.cardStyles[p.cardBg]} width={LIST_CARD_WIDTH} /></li>)}
        </ul>
      )}
      {isPitch && <ChemBreakdown slots={slots} squad={solution.players} chem={chem} lookups={data.lookups} />}
    </div>
  );
}
