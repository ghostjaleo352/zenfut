import type { SelectOption } from '../../components/MultiSelect';
import { SingleSelect } from '../../components/SingleSelect';
import {
  COUNT_BOUNDS, ELEMENT_KINDS, isTeamKind, kindLabel, TEAM_KINDS,
  type BonusDraft, type BonusKind, type ElementKind, type StatKey, type TeamKind,
} from '../../lib/generator/generatorForm';
import { teamBonusText } from '../../lib/generator/generatorView';
import type { FilterOptions } from '../players/filterOptions';
import { Stepper } from './Stepper';
import { useT } from '../../lib/i18n/useT';
import type { TKey } from '../../lib/i18n';

const STATS: readonly { key: StatKey; label: TKey }[] = [
  { key: 'att', label: 'stats.attLong' },
  { key: 'ctl', label: 'stats.ctlLong' },
  { key: 'def', label: 'stats.defLong' },
] as const;
/* Texts: generator.bonus.* (placeholders, search, teamNames — the screen-reader names of the team criteria, whose
   visible caption "Cuántos distintos" is decorative — and counted, what the count stepper counts). */
const OPS = [['min', 'generator.bonus.min'], ['max', 'generator.bonus.max']] as const;

const optionsFor = (kind: ElementKind, options: FilterOptions): readonly SelectOption<string | number>[] =>
  kind === 'nation' ? options.nations
    : kind === 'league' ? options.leagues
      : kind === 'club' ? options.clubs
        : options.rarities;

interface Props {
  draft: BonusDraft;
  /** One-based position shown in labels ("bonus 2"). */
  index: number;
  options: FilterOptions;
  onChange: (next: BonusDraft) => void;
  onRemove: (key: number) => void;
}

/** A row of criterion toggle buttons with a small caption (one pressed per bonus, Tab moves between them). */
function KindRow({ caption, kinds, draft, onPick }: {
  caption: string; kinds: readonly BonusKind[]; draft: BonusDraft; onPick: (kind: BonusKind) => void;
}) {
  const t = useT();
  return (
    <div className="gen-kinds-row">
      <span className="gen-kinds-cap" aria-hidden="true">{caption}</span>
      <div className="gen-kinds">
        {kinds.map((kind) => (
          <button
            key={kind} type="button" aria-pressed={draft.kind === kind} className={draft.kind === kind ? 'on' : ''}
            aria-label={isTeamKind(kind) ? t(`generator.bonus.teamNames.${kind}`) : undefined} onClick={() => onPick(kind)}
          >
            {kindLabel(kind)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "Minimum / maximum" and the count for a team bonus (how many card types / nations / leagues / clubs). */
function TeamCondition({ draft, kind, context, onChange }: {
  draft: BonusDraft; kind: TeamKind; context: string; onChange: (next: BonusDraft) => void;
}) {
  const t = useT();
  return (
    <div className="gen-team">
      <div className="gen-seg gen-team-op" role="group" aria-label={t('generator.bonus.condition', { context })}>
        {OPS.map(([op, label]) => (
          <button
            key={op} type="button" aria-pressed={draft.op === op} className={draft.op === op ? 'on' : ''}
            onClick={() => onChange({ ...draft, op })}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <Stepper
        label={t('generator.bonus.count')} context={t('generator.bonus.countContext', { counted: t(`generator.bonus.counted.${kind}`), context })} value={draft.count} min={COUNT_BOUNDS.min} max={COUNT_BOUNDS.max} signed={false}
        onChange={(count) => onChange({ ...draft, count })}
      />
      <p className="gen-team-text">
        <b>{teamBonusText({ kind, op: draft.op, value: draft.count })}</b>{t('generator.bonus.teamText')}
      </p>
    </div>
  );
}

/**
 * One bonus: its criterion (cards of one nation / league / club, or how many different card types / nations / leagues /
 * clubs the squad has), the target or condition, and the Ataque / Control / Defensa it adds.
 */
export function BonusRow({ draft, index, options, onChange, onRemove }: Props) {
  const t = useT();
  const context = t('generator.bonus.context', { n: index });
  const pick = (kind: BonusKind) => { if (draft.kind !== kind) onChange({ ...draft, kind, id: null }); };
  const { kind } = draft;
  return (
    <li className="gen-bonus">
      <div className="gen-bonus-top">
        <span className="gen-bonus-name">{t('generator.bonus.name', { n: index })}</span>
        <button type="button" className="gen-x" aria-label={t('generator.bonus.remove', { n: index })} onClick={() => onRemove(draft.key)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" /></svg>
        </button>
      </div>
      <div className="gen-kinds-group" role="group" aria-label={t('generator.bonus.criterion', { n: index })}>
        <KindRow caption={t('generator.bonus.cardsOf')} kinds={ELEMENT_KINDS} draft={draft} onPick={pick} />
        <KindRow caption={t('generator.bonus.howMany')} kinds={TEAM_KINDS} draft={draft} onPick={pick} />
      </div>
      {isTeamKind(kind) ? (
        <TeamCondition draft={draft} kind={kind} context={context} onChange={onChange} />
      ) : (
        <SingleSelect
          key={kind} label={t('generator.bonus.selectLabel', { kind: kindLabel(kind), context })} options={optionsFor(kind, options)}
          value={draft.id} placeholder={t(`generator.bonus.placeholders.${kind}`)} searchPlaceholder={t(`generator.bonus.search.${kind}`)}
          onChange={(id) => onChange({ ...draft, id })}
        />
      )}
      <div className="gen-steps">
        {STATS.map((s) => (
          <Stepper
            key={s.key} label={t(s.label)} context={context} value={draft[s.key]}
            onChange={(value) => onChange({ ...draft, [s.key]: value })}
          />
        ))}
      </div>
    </li>
  );
}
