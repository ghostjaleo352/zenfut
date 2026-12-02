import type { Player } from '../data/types';
import type { StatGains } from '../lib/evo/statGains';
import { GameNumeral } from './GameNumeral';
import './StatsPanel.css';
import { useT } from '../lib/i18n/useT';

const MAX_STAT = 99;
const STATS = [
  { key: 'att', cls: 'att' },
  { key: 'ctl', cls: 'ctl' },
  { key: 'def', cls: 'def' },
] as const;

const barPercent = (value: number) => Math.max(0, Math.min(100, (value / MAX_STAT) * 100));

interface Props {
  player: Pick<Player, 'att' | 'ctl' | 'def'>;
  /** What an evolution added to each stat: shown as a small green «+N» in its box. */
  gains?: StatGains;
  /** Stats to highlight (the ones the current ranking uses). */
  hot?: readonly string[];
}

/** Big visual game stats (ATA / CON / DEF, 0-99) for a card: large numbers over a coloured bar. */
export function StatsPanel({ player, gains, hot }: Props) {
  const t = useT();
  return (
    <dl className="mf-panel" aria-label={t('stats.panel')}>
      {STATS.map(({ key, cls }) => {
        const gain = gains?.[key] ?? 0;
        return (
          <div key={key} className={`mf-stat mf-${cls}${hot?.includes(key) ? ' mf-hot' : ''}`}>
            <dt>{t(`stats.${key}`)}</dt>
            <dd><GameNumeral value={player[key]} /></dd>
            <span className="mf-bar" aria-hidden="true"><i style={{ width: `${barPercent(player[key])}%` }} /></span>
            {gain > 0 && <span className="mf-gain"><span className="sr-only">{t('stats.gain')}</span>+{gain}</span>}
          </div>
        );
      })}
    </dl>
  );
}
