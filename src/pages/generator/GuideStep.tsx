import { useId, useState } from 'react';
import { DUEL_TYPES, type DuelType, type FatalCard } from '../../engine/fatal';
import type { Advice, GuideStatus, Outcome } from '../../engine/myClubGuide';
import type { GuideSession } from '../../lib/guide/guideSession';
import { coverText, endText, oddsText, statName, statShort, type CardInfo } from '../../lib/guide/guideText';
import type { KnownRival } from '../../lib/guide/rivalCandidates';
import type { HintKind, RivalHint } from '../../lib/guide/rivalHints';
import { RivalInputPanel, type RivalTools } from './RivalInputPanel';
import { useT } from '../../lib/i18n/useT';
import { Rich } from '../../lib/i18n/Rich';

const RESULTS: readonly Outcome[] = ['win', 'draw', 'loss'];

/** The card (and, on my turn, the stat) really played when it was not the advised one. */
export interface Played { cardId: string; type: DuelType }

export interface StepProps {
  status: GuideStatus;
  session: GuideSession;
  /** null while it is being computed (or before the rival stat is known). */
  advice: Advice | null;
  pending: boolean;
  info: (id: string) => CardInfo | undefined;
  rivalTools: RivalTools;
  onRivalStat: (stat: DuelType) => void;
  onHint: (kind: HintKind, hint: RivalHint | null) => void;
  onSlot: (slot: string | undefined) => void;
  onKnown: (known: KnownRival | undefined) => void;
  onResult: (result: Outcome, played: Played | null) => void;
  onReset: () => void;
}

/** "¿Cómo ha ido?": the result of the duel, which also moves the guide to the next one. */
function ResultButtons({ onResult }: { onResult: (result: Outcome) => void }) {
  const t = useT();
  const labelId = useId();
  return (
    <div className="guide-block">
      <p className="guide-q" id={labelId}>{t('guide.howWent')}</p>
      <div className="guide-row" role="group" aria-labelledby={labelId}>
        {RESULTS.map((r) => (
          <button key={r} type="button" className={`guide-btn ${r}`} onClick={() => onResult(r)}>
            {t(`guide.resultButton.${r}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "Elige ATAQUE con Zidane 95": the stat in its colour and the value as a chip, in the language's word order. */
function PickLine({ k, type, name, stat, value }: { k: 'guide.pickAnswer' | 'guide.pickChoose'; type: DuelType; name: string; stat: string; value: number }) {
  const t = useT();
  // The placeholders are left in the text and split out, so each value gets its own element whatever the word order.
  const parts = t(k, { name: '{name}', stat: '{stat}', value: '{value}' }).replace(/<\/?b>/g, '').split(/(\{name\}|\{stat\}|\{value\})/);
  return (
    <>
      {parts.map((part, i) => {
        if (part === '{name}') return <b key={i}>{name}</b>;
        if (part === '{stat}') return <b key={i} className={type}>{stat}</b>;
        if (part === '{value}') return <span key={i} className={`guide-val ${type}`}>{value}</span>;
        return part;
      })}
    </>
  );
}

/** The card and stat to play, its duel value, and the simulated chance of winning the match. */
function Pick({ answer, advice, info, labelOf }: { answer: boolean; advice: Advice; info: CardInfo; labelOf: (id: string) => string }) {
  const cover = coverText(advice, info.name, labelOf);
  const stat = statName(advice.type);
  const value = info.card[advice.type];
  return (
    <div className="guide-pick">
      <p className="guide-pick-main">
        {answer
          ? <PickLine k="guide.pickAnswer" type={advice.type} name={info.name} stat={stat} value={value} />
          : <PickLine k="guide.pickChoose" type={advice.type} name={info.name} stat={stat} value={value} />}
      </p>
      {cover && <p className="guide-cover">{cover}</p>}
      <p className="guide-odds">{oddsText(advice)}</p>
    </div>
  );
}

interface OtherProps {
  hand: readonly FatalCard[];
  info: (id: string) => CardInfo | undefined;
  advice: Advice;
  /** My turn: the stat can differ too. On the rival's turn it is always the counter stat. */
  chooseStat: boolean;
  value: Played | null;
  onChange: (played: Played) => void;
}

/** "¿Has jugado otra carta?": record the card really played, so the rest of the guide stays right. */
function OtherCard({ hand, info, advice, chooseStat, value, onChange }: OtherProps) {
  const t = useT();
  const current = value ?? { cardId: advice.cardId, type: advice.type };
  const changed = current.cardId !== advice.cardId || current.type !== advice.type;
  const picked = info(current.cardId);
  const pickType = (raw: string) => DUEL_TYPES.find((t) => t === raw) ?? current.type;
  return (
    <>
      <details className="guide-other">
        <summary>{t('guide.otherCard')}</summary>
        <div className="guide-other-row">
          <select
            className="guide-select" aria-label={t('guide.cardPlayed')} value={current.cardId}
            onChange={(e) => onChange({ ...current, cardId: e.target.value })}
          >
            {hand.map((c) => (
              <option key={c.id} value={c.id}>{info(c.id)?.name ?? c.id} · {statShort(current.type)} {c[current.type]}</option>
            ))}
          </select>
          {chooseStat && (
            <select
              className="guide-select" aria-label={t('guide.statChosen')} value={current.type}
              onChange={(e) => onChange({ ...current, type: pickType(e.target.value) })}
            >
              {DUEL_TYPES.map((d) => <option key={d} value={d}>{statName(d)}</option>)}
            </select>
          )}
        </div>
      </details>
      {changed && picked && (
        <p className="guide-note">
          <Rich k="guide.willRecord" params={{ name: picked.name, stat: statName(current.type), value: picked.card[current.type] }} />
        </p>
      )}
    </>
  );
}

function Calculating() {
  const t = useT();
  return <p className="guide-calc">{t('guide.calculating')}</p>;
}

/** Rival turn: the stat it chose, the optional clue, then the card to answer with. */
function RivalTurn(props: StepProps & { played: Played | null; onPlayed: (p: Played) => void }) {
  const t = useT();
  const { status, session, advice, pending, info, rivalTools, onRivalStat, onHint, onSlot, onKnown, onResult, played, onPlayed } = props;
  const labelId = useId();
  const pickInfo = advice ? info(advice.cardId) : undefined;
  let answer = null;
  if (session.rivalStat) {
    answer = pending || !advice || !pickInfo ? <Calculating /> : (
      <>
        <Pick answer advice={advice} info={pickInfo} labelOf={rivalTools.labelOf} />
        <OtherCard hand={status.hand} info={info} advice={advice} chooseStat={false} value={played} onChange={onPlayed} />
        <ResultButtons onResult={(r) => onResult(r, played)} />
      </>
    );
  }
  return (
    <>
      <div className="guide-block">
        <p className="guide-q" id={labelId}>{t('guide.rivalStat')}</p>
        <div className="guide-row" role="group" aria-labelledby={labelId}>
          {DUEL_TYPES.map((d) => (
            <button
              key={d} type="button" aria-pressed={session.rivalStat === d} aria-label={t(`guide.statLabel.${d}`)}
              className={`guide-btn ${d}${session.rivalStat === d ? ' on' : ''}`} onClick={() => onRivalStat(d)}
            >
              {statShort(d)}
            </button>
          ))}
        </div>
      </div>
      <RivalInputPanel
        tools={rivalTools} value={{ slot: session.slot, hints: session.hints, known: session.known }}
        onSlot={onSlot} onHint={onHint} onKnown={onKnown}
      />
      {answer}
    </>
  );
}

/** The current step of the match: my turn, the rival's, duel 11 or the final score. Keyed by duel, so it starts clean. */
export function GuideStep(props: StepProps) {
  const t = useT();
  const { status, advice, pending, info, rivalTools, onResult, onReset } = props;
  const [played, setPlayed] = useState<Played | null>(null);
  const { phase, score } = status;

  if (phase === 'over') {
    const end = endText(score);
    return (
      <>
        <p className={`guide-end ${end.tone}`}>{end.text}</p>
        <button type="button" className="guide-btn" onClick={onReset}>{t('guide.newMatch')}</button>
      </>
    );
  }

  if (phase === 'final') {
    const last = status.hand[0] ? info(status.hand[0].id) : undefined;
    return (
      <>
        <span className="guide-turn">{t('guide.duel11')}</span>
        <p className="guide-q">{t('guide.tie', { n: score.me })}</p>
        {last && (
          <p className="guide-pick-main">
            <Rich k="guide.lastPlayer" params={{ name: last.name }} /> <span className="guide-val">{t('guide.sum', { n: last.card.finalSum })}</span>
          </p>
        )}
        <p className="guide-help">{t('guide.duel11Help')}</p>
        <ResultButtons onResult={(r) => onResult(r, null)} />
      </>
    );
  }

  const n = status.duel + 1;
  if (phase === 'answer') {
    return (
      <>
        <span className="guide-turn rival">{t('guide.rivalTurn', { n })}</span>
        <RivalTurn {...props} played={played} onPlayed={setPlayed} />
      </>
    );
  }

  const pickInfo = advice ? info(advice.cardId) : undefined;
  return (
    <>
      <span className="guide-turn">{t('guide.myTurn', { n })}</span>
      {pending || !advice || !pickInfo ? <Calculating /> : (
        <>
          <Pick answer={false} advice={advice} info={pickInfo} labelOf={rivalTools.labelOf} />
          <OtherCard hand={status.hand} info={info} advice={advice} chooseStat value={played} onChange={setPlayed} />
          <ResultButtons onResult={(r) => onResult(r, played)} />
        </>
      )}
    </>
  );
}
