import type { HlOdds, HlSide } from '../../engine/higherLower';
import { useT } from '../../lib/i18n/useT';

const pct = (n: number, total: number): string => `${total ? Math.round((n / total) * 100) : 0}%`;

/** HIGHER / LOWER with the chance of each over the possible next cards; the likelier one is highlighted. */
export function OddsButtons({ odds, best, candidates }: { odds: HlOdds | null; best: HlSide | null; candidates: number }) {
  const t = useT();
  if (!odds) return <p className="hl-note hl-odds-wait">{t('higherLower.waiting')}</p>;
  if (odds.total === 0) return <p className="hl-note hl-odds-wait" role="status">{t('higherLower.none')}</p>;
  const side = (s: HlSide, n: number) => (
    <div className={`hl-odd hl-odd-${s}${best === s ? ' hl-odd-best' : ''}`}>
      <span className="hl-odd-name">{t(`higherLower.${s}`)}</span>
      <b className="hl-odd-pct">{pct(n, odds.total)}</b>
      {best === s && <span className="hl-odd-tag">{t('higherLower.recommend')}</span>}
    </div>
  );
  return (
    <div className="hl-odds" role="status" aria-live="polite">
      <div className="hl-odds-row">
        {side('lower', odds.lower)}
        {side('higher', odds.higher)}
      </div>
      <p className="hl-note">
        {t.n('higherLower.possible', candidates)}
      </p>
    </div>
  );
}
