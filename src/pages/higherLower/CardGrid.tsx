import { useMemo, useState } from 'react';
import { Card } from '../../components/Card';
import type { CardStyle, Player } from '../../data/types';
import { normalizeText } from '../../lib/cards/playerFilters';
import { useT } from '../../lib/i18n/useT';

/** Cards drawn at once: enough to scan, never thousands of images. */
const GRID_LIMIT = 48;
const GRID_CARD_W = 124;
const MIN_QUERY = 2;

interface Props {
  players: readonly Player[];
  styleOf: (p: Player) => CardStyle | undefined;
  onPick: (p: Player) => void;
  title?: string;
  /** Show nothing until a name is typed (the whole game is too many cards to list). */
  requireQuery?: boolean;
}

/** A name filter over a set of cards, shown as a grid of small cards (best rating first); a click picks one. */
export function CardGrid({ players, styleOf, onPick, title, requireQuery = false }: Props) {
  const t = useT();
  const [query, setQuery] = useState('');
  const q = normalizeText(query);
  const matching = useMemo(
    () => (q.length < MIN_QUERY ? (requireQuery ? [] : players) : players.filter((p) => normalizeText(p.name).includes(q)))
      .slice().sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name, 'es')),
    [players, q, requireQuery],
  );
  const shown = matching.slice(0, GRID_LIMIT);
  return (
    <div className="hl-grid-box">
      {title && <p className="hl-grid-title">{title}</p>}
      <input className="hl-search" type="search" value={query} placeholder={requireQuery ? t('higherLower.searchPlaceholder') : t('higherLower.filterGrid')}
        aria-label={title ?? t('higherLower.filterGrid')} onChange={(e) => setQuery(e.target.value)} />
      {shown.length > 0 && (
        <div className="hl-grid" role="list">
          {shown.map((p) => (
            <div role="listitem" key={p.id}>
              <Card player={p} style={styleOf(p)} width={GRID_CARD_W} interactive={false} onClick={onPick} />
            </div>
          ))}
        </div>
      )}
      {matching.length > GRID_LIMIT && <p className="hl-note">{t('higherLower.gridMore', { shown: GRID_LIMIT, total: matching.length })}</p>}
      {!requireQuery && matching.length === 0 && <p className="hl-note">{t('higherLower.none')}</p>}
    </div>
  );
}
