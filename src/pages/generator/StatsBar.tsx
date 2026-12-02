import type { WinStats } from '../../engine/fatal';
import { formatPct } from '../../lib/generator/generatorView';
import { useT } from '../../lib/i18n/useT';

interface Props { stats: WinStats }

/** Stacked win / draw / loss bar. */
export function StatsBar({ stats }: Props) {
  const t = useT();
  const label = t('generator.wdl', { win: formatPct(stats.win), draw: formatPct(stats.draw), loss: formatPct(stats.loss) });
  return (
    <div className="gen-wdl" role="img" aria-label={label}>
      <span className="win" style={{ flexGrow: stats.win }} />
      <span className="draw" style={{ flexGrow: stats.draw }} />
      <span className="loss" style={{ flexGrow: stats.loss }} />
    </div>
  );
}
