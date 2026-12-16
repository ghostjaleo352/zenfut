import { useEffect, useMemo, useRef, useState } from 'react';
import type { SelectOption } from '../../components/MultiSelect';
import { hideOnError } from '../../lib/cards/assets';
import { normalizeText } from '../../lib/cards/playerFilters';
import { useT } from '../../lib/i18n/useT';

/** Tiles drawn at once; typing narrows the rest. */
const TILE_LIMIT = 60;

interface Props<T extends string | number> {
  title: string;
  options: readonly SelectOption<T>[];
  value: T | null;
  onPick: (value: T) => void;
  onClose: () => void;
}

/** The options of one clue as a grid of tiles (image, name, how many cards), 6 per row, with a name filter. */
export function ClueGrid<T extends string | number>({ title, options, value, onPick, onClose }: Props<T>) {
  const t = useT();
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  // Opening a clue puts the cursor in its filter, so the user can type at once (one click less).
  useEffect(() => { search.current?.focus(); }, [title]);
  const q = normalizeText(query);
  const matching = useMemo(() => (q ? options.filter((o) => normalizeText(o.label).includes(q)) : options), [options, q]);
  const shown = matching.slice(0, TILE_LIMIT);
  return (
    <div className="hl-clue-grid panel" role="dialog" aria-label={title}>
      <div className="hl-clue-grid-head">
        <b>{title}</b>
        <button type="button" className="gen-x" aria-label={t('higherLower.cancel')} onClick={onClose}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" /></svg>
        </button>
      </div>
      {options.length > 12 && (
        <input ref={search} className="hl-search" type="search" value={query} placeholder={t('higherLower.filterGrid')}
          aria-label={title} onChange={(e) => setQuery(e.target.value)} />
      )}
      <div className="hl-tiles" role="listbox" aria-label={title}>
        {shown.map((o) => (
          <button key={o.value} type="button" role="option" aria-selected={o.value === value}
            className={`hl-tile${o.value === value ? ' on' : ''}${o.imgShape === 'card' ? ' hl-tile-card' : ''}`} onClick={() => onPick(o.value)}>
            {o.imgSrc ? <img src={o.imgSrc} alt="" loading="lazy" onError={hideOnError} /> : <span className="hl-tile-text">{o.label}</span>}
            {o.imgSrc && <span className="hl-tile-name">{o.label}</span>}
            {o.count !== undefined && <span className="hl-tile-count">{o.count}</span>}
          </button>
        ))}
      </div>
      {matching.length > TILE_LIMIT && <p className="hl-note">{t('higherLower.gridMore', { shown: TILE_LIMIT, total: matching.length })}</p>}
      {matching.length === 0 && <p className="hl-note">{t('components.noResults')}</p>}
    </div>
  );
}
