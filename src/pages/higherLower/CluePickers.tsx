import { useMemo, useState } from 'react';
import type { SelectOption } from '../../components/MultiSelect';
import type { DataBundle, Player } from '../../data/types';
import type { HlClues } from '../../engine/higherLower';
import { cardBgUrl, clubUrl, faceUrl, hideOnError, nationUrl } from '../../lib/cards/assets';
import { useT } from '../../lib/i18n/useT';
import { POSITIONS } from '../players/filterOptions';
import { ClueGrid } from './ClueGrid';
import '../../styles/generator.css';

type ClueKey = keyof HlClues;
type ClueValue = string | number;

interface Props {
  data: DataBundle;
  pool: readonly Player[];
  clues: HlClues;
  onChange: <K extends ClueKey>(key: K, value: HlClues[K]) => void;
}

/** Counts the deck's cards per value of one field; first card seen per value is kept for its image. */
function tally<V extends ClueValue>(pool: readonly Player[], key: (p: Player) => V): Map<V, { count: number; first: Player }> {
  const out = new Map<V, { count: number; first: Player }>();
  for (const p of pool) {
    const k = key(p);
    const e = out.get(k);
    if (e) e.count += 1;
    else out.set(k, { count: 1, first: p });
  }
  return out;
}

const byCount = <T extends ClueValue>(a: SelectOption<T>, b: SelectOption<T>) => (b.count ?? 0) - (a.count ?? 0);

function colorOptions(data: DataBundle, pool: readonly Player[]): SelectOption<string>[] {
  return [...tally(pool, (p) => p.color)].map(([value, e]) => ({
    value, label: data.lookups.rarities[value]?.name ?? value, count: e.count, imgSrc: cardBgUrl(e.first.cardBg), imgShape: 'card' as const,
  })).sort(byCount);
}

function nationOptions(data: DataBundle, pool: readonly Player[]): SelectOption<number>[] {
  return [...tally(pool, (p) => p.nationId)].map(([value, e]) => ({
    value, label: data.lookups.nations[String(value)]?.name ?? String(value), count: e.count, imgSrc: nationUrl(value),
  })).sort(byCount);
}

function clubOptions(data: DataBundle, pool: readonly Player[]): SelectOption<number>[] {
  return [...tally(pool, (p) => p.clubId)].map(([value, e]) => ({
    value, label: data.lookups.clubs[String(value)]?.name ?? String(value), count: e.count, imgSrc: clubUrl(value),
  })).sort(byCount);
}

function positionOptions(pool: readonly Player[]): SelectOption<string>[] {
  const counts = tally(pool, (p) => p.pos);
  return POSITIONS.filter((pos) => counts.has(pos)).map((pos) => ({ value: pos, label: pos, count: counts.get(pos)?.count }));
}

/**
 * One option per real player (baseId): his longest card name (e.g. "Ethan Mbappe" rather than "Mbappé") with his best
 * card's rating and position, its face and how many cards he has, so namesakes stay apart.
 */
function playerOptions(pool: readonly Player[]): SelectOption<number>[] {
  const byBase = new Map<number, { name: string; best: Player; count: number }>();
  for (const p of pool) {
    const e = byBase.get(p.baseId);
    if (!e) { byBase.set(p.baseId, { name: p.name, best: p, count: 1 }); continue; }
    e.count += 1;
    if (p.name.length > e.name.length) e.name = p.name;
    if (p.rating > e.best.rating) e.best = p;
  }
  return [...byBase].map(([value, e]) => ({ value, label: `${e.name} · ${e.best.rating} ${e.best.pos}`, count: e.count, imgSrc: faceUrl(e.best.face) }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
}

/**
 * The 5 clues the game can give about the next card (card type, nation, position, club, the player himself). Each is a
 * button; it opens its options as a grid of tiles (6 per row) below, and a chosen clue can be removed with its ×.
 */
export function CluePickers({ data, pool, clues, onChange }: Props) {
  const t = useT();
  const [open, setOpen] = useState<ClueKey | null>(null);
  const options = useMemo<Record<ClueKey, readonly SelectOption<ClueValue>[]>>(() => ({
    color: colorOptions(data, pool), nationId: nationOptions(data, pool), pos: positionOptions(pool),
    clubId: clubOptions(data, pool), baseId: playerOptions(pool),
  }), [data, pool]);
  const fields: { key: ClueKey; label: string; placeholder: string }[] = [
    { key: 'color', label: t('higherLower.clue.color'), placeholder: t('higherLower.cluePlaceholder.color') },
    { key: 'nationId', label: t('higherLower.clue.nation'), placeholder: t('higherLower.cluePlaceholder.nation') },
    { key: 'pos', label: t('higherLower.clue.pos'), placeholder: t('higherLower.cluePlaceholder.pos') },
    { key: 'clubId', label: t('higherLower.clue.club'), placeholder: t('higherLower.cluePlaceholder.club') },
    { key: 'baseId', label: t('higherLower.clue.player'), placeholder: t('higherLower.cluePlaceholder.player') },
  ];
  const openField = fields.find((f) => f.key === open);
  return (
    <fieldset className="hl-clues panel">
      <legend className="gen-h2">{t('higherLower.clues')}</legend>
      {fields.map(({ key, label, placeholder }) => {
        const value = clues[key];
        const chosen = value === null ? undefined : options[key].find((o) => o.value === value);
        return (
          <div key={key} className="hl-clue">
            <span className="hl-clue-label">{label}</span>
            <div className="hl-clue-field">
              <button type="button" className={`hl-clue-btn${open === key ? ' open' : ''}${chosen ? ' set' : ''}`} aria-expanded={open === key}
                aria-label={chosen ? `${label}: ${chosen.label}` : label} onClick={() => setOpen(open === key ? null : key)}>
                {chosen?.imgSrc && <img src={chosen.imgSrc} alt="" className={chosen.imgShape === 'card' ? 'hl-clue-img-card' : undefined} onError={hideOnError} />}
                <span>{chosen ? chosen.label : placeholder}</span>
              </button>
              {chosen && (
                <button type="button" className="gen-x hl-clue-x" aria-label={t('higherLower.clearClue', { clue: label })} onClick={() => onChange(key, null)}>
                  <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" /></svg>
                </button>
              )}
            </div>
          </div>
        );
      })}
      {openField && (
        <ClueGrid title={openField.label} options={options[openField.key]} value={clues[openField.key]}
          onClose={() => setOpen(null)}
          onPick={(v) => { onChange(openField.key, v as never); setOpen(null); }} />
      )}
    </fieldset>
  );
}
