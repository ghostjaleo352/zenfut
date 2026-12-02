import { useT } from '../lib/i18n/useT';
interface Props { att: number; ctl: number; def: number }

/** Effective ATA / CON / DEF of a card in its slot; the highest one is highlighted (the replacement order is by it). */
export function StatTriplet({ att, ctl, def }: Props) {
  const t = useT();
  const top = Math.max(att, ctl, def);
  const label = t('stats.triplet', { att, ctl, def });
  return (
    <span className="stat-triplet" role="group" aria-label={label} title={label}>
      <b className={`att${att === top ? ' top' : ''}`}>{att}</b>
      <b className={`ctl${ctl === top ? ' top' : ''}`}>{ctl}</b>
      <b className={`def${def === top ? ' top' : ''}`}>{def}</b>
    </span>
  );
}
