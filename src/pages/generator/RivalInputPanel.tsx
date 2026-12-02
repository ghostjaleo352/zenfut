import { useId, useMemo, useState } from 'react';
import type { Player } from '../../data/types';
import { faceUrl, hideOnError } from '../../lib/cards/assets';
import { searchLockable, type LockIndexEntry } from '../../lib/generator/lockedPlayers';
import { cardLabel, strongest, type KnownRival } from '../../lib/guide/rivalCandidates';
import type { HintEntry, HintKind, RivalHint } from '../../lib/guide/rivalHints';
import { RivalHintPicker } from './RivalHintPicker';
import { useT } from '../../lib/i18n/useT';

/** What the rival input needs from the match: the searchable cards and the narrowing helpers. */
export interface RivalTools {
  hintIndex: readonly HintEntry[];
  /** Pitch positions to choose the slot from. */
  slots: readonly string[];
  /** Name index of the cards the rival may play (under its OVR cap). */
  knownIndex: readonly LockIndexEntry[];
  /** Cards that can play the slot and match the attribute (null while nothing narrows them). */
  candidatesOf: (slot: string | undefined, hints: readonly RivalHint[]) => readonly Player[] | null;
  /** "Espart 96" for a card id. */
  labelOf: (id: string) => string;
}

export interface RivalSelection { slot?: string; hints: readonly RivalHint[]; known?: KnownRival }

interface Props {
  tools: RivalTools;
  value: RivalSelection;
  onSlot: (slot: string | undefined) => void;
  onHint: (kind: HintKind, hint: RivalHint | null) => void;
  onKnown: (known: KnownRival | undefined) => void;
}

type Mode = 'clue' | 'known';
const MODES: readonly Mode[] = ['known', 'clue'];
const SUMMARY_SHOWN = 4;
const HINT_KINDS: readonly HintKind[] = ['nation', 'league', 'club', 'icon', 'hero'];

const CloseIcon = () => <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" /></svg>;

/** "Sé qué carta es": a name search over the cards the rival may play; the pick is the card it plays. */
function KnownCard({ tools, value, onKnown }: { tools: RivalTools; value?: KnownRival; onKnown: Props['onKnown'] }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchLockable(tools.knownIndex, query), [tools.knownIndex, query]);
  const inputId = useId();
  if (value) {
    return (
      <div className="guide-hint">
        <span className="guide-hint-label">{t('guide.rivalInput.card')}</span>
        <span className="guide-hint-chip">
          <span>{value.label}</span>
          <button type="button" className="gen-x" aria-label={t('guide.rivalInput.removeCard', { label: value.label })} onClick={() => onKnown(undefined)}>
            <CloseIcon />
          </button>
        </span>
      </div>
    );
  }
  const noMatch = query.trim().length >= 2 && results.length === 0;
  return (
    <div className="guide-hint">
      <label className="guide-hint-label" htmlFor={inputId}>{t('guide.rivalInput.card')}</label>
      <input
        id={inputId} type="search" className="gen-lock-search" value={query} placeholder={t('guide.rivalInput.namePlaceholder')}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results.length) {
            e.preventDefault();
            onKnown({ id: results[0].id, label: cardLabel(results[0]) });
          }
        }}
      />
      {results.length > 0 && (
        <ul className="guide-hint-results" aria-label={t('guide.rivalInput.found')}>
          {results.map((p) => (
            <li key={p.id}>
              <button type="button" className="guide-card-row" onClick={() => onKnown({ id: p.id, label: cardLabel(p) })}>
                <img src={faceUrl(p.face)} alt="" width={22} height={22} loading="lazy" onError={hideOnError} />
                <span className="guide-hint-name">{p.name}</span>
                <small>{p.rating} · {p.pos}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className={noMatch ? 'gen-help' : 'sr-only'} role="status">
        {noMatch ? t('guide.rivalInput.noMatch', { query: query.trim() }) : ''}
      </p>
    </div>
  );
}

/** Step 1 of "Acotar": the slot of the pitch where the rival has the card. */
function SlotGrid({ slots, value, onSlot }: { slots: readonly string[]; value?: string; onSlot: Props['onSlot'] }) {
  const t = useT();
  const labelId = useId();
  return (
    <div className="guide-hint">
      <span className="guide-hint-label" id={labelId}>{t('guide.rivalInput.slot')}</span>
      <div className="guide-slots" role="group" aria-labelledby={labelId}>
        {slots.map((s) => (
          <button
            key={s} type="button" className={`guide-chipbtn${value === s ? ' on' : ''}`} aria-pressed={value === s}
            onClick={() => onSlot(value === s ? undefined : s)}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

/** How many cards remain after narrowing, and the strongest of them. */
function Candidates({ cards }: { cards: readonly Player[] }) {
  const t = useT();
  if (!cards.length) return <p className="gen-help" role="status">{t('guide.rivalInput.noneMatch')}</p>;
  const top = strongest(cards, SUMMARY_SHOWN).map(cardLabel).join(', ');
  const n = cards.length;
  return (
    <p className="guide-cands" role="status">
      Posibles: <b>{n} {n === 1 ? 'carta' : 'cartas'}</b> — {top}{n > SUMMARY_SHOWN ? '…' : ''}
    </p>
  );
}

/** What the user knows about the rival card: the exact card, or its slot and an attribute to narrow it down. */
export function RivalInputPanel({ tools, value, onSlot, onHint, onKnown }: Props) {
  const t = useT();
  const [mode, setMode] = useState<Mode>(value.known ? 'known' : 'clue');
  const labelId = useId();
  const cards = tools.candidatesOf(value.slot, value.hints);
  const change = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    onKnown(undefined);
    onSlot(undefined);
    HINT_KINDS.forEach((k) => onHint(k, null));
  };
  return (
    <div className="guide-block">
      <p className="guide-q" id={labelId}>{t('guide.rivalInput.whatKnown')} <small>{t('guide.rivalInput.optional')}</small></p>
      <div className="guide-modes" role="group" aria-labelledby={labelId}>
        {MODES.map((m) => (
          <button
            key={m} type="button" aria-pressed={mode === m}
            className={`guide-btn${mode === m ? ' on' : ''}`} onClick={() => change(m)}
          >
            {t(`guide.rivalInput.${m}`)}
          </button>
        ))}
      </div>
      {mode === 'known' ? (
        <KnownCard tools={tools} value={value.known} onKnown={onKnown} />
      ) : (
        <>
          <SlotGrid slots={tools.slots} value={value.slot} onSlot={onSlot} />
          <RivalHintPicker index={tools.hintIndex} value={value.hints} onChange={onHint} label={t('guide.rivalInput.hintsLabel')} />
          {cards && <Candidates cards={cards} />}
        </>
      )}
    </div>
  );
}
