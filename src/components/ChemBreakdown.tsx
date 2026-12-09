import type { Lookups, Player } from '../data/types';
import type { ChemResult, PlayerChem } from '../engine/chemistry';
import { useT } from '../lib/i18n/useT';
import { TeamCounts } from './TeamCounts';

const CHEM_DIAMONDS = [1, 2, 3] as const;
const NO_POINTS = '—';

/** Points cell: "+2" with the group size underneath; icons, heroes and out-of-position cards get a dash. */
function PointsCell({ pts, count, applies }: { pts: number; count: number; applies: boolean }) {
  if (!applies) return <td className="pts none">{NO_POINTS}</td>;
  return (
    <td className={`pts${pts > 0 ? ' some' : ''}`}>
      <b>{pts > 0 ? `+${pts}` : '0'}</b>
      <small>×{count}</small>
    </td>
  );
}

interface RowProps { slot: string; player: Player; chem: PlayerChem }

function ChemRow({ slot, player, chem }: RowProps) {
  const t = useT();
  const counts = chem.reason === 'normal';
  return (
    <tr className={chem.chem >= 3 ? 'full' : chem.chem === 0 ? 'zero' : undefined}>
      <th scope="row">
        <div className="who">
          <span className="slot">{slot}</span>
          <span className="name" title={player.name}>{player.name}</span>
          <span className="ovr">{player.rating}</span>
        </div>
      </th>
      <td className="chem">
        <span className="gen-diamonds" aria-hidden="true">
          {CHEM_DIAMONDS.map((n) => <i key={n} className={n <= chem.chem ? 'on' : ''} />)}
        </span>
        <b aria-label={t('components.chem.of3', { chem: chem.chem })}>{chem.chem}</b>
      </td>
      <PointsCell pts={chem.nationPts} count={chem.nationCount} applies={counts} />
      <PointsCell pts={chem.clubPts} count={chem.clubCount} applies={counts} />
      <PointsCell pts={chem.leaguePts} count={chem.leagueCount} applies={counts} />
      <td className={`reason ${chem.reason}`}>{t(`components.chem.reasons.${chem.reason}`)}</td>
    </tr>
  );
}

interface Props {
  slots: readonly string[];
  squad: readonly Player[];
  chem: ChemResult;
  lookups: Lookups;
}

/** Per-player chemistry (points from nation / club / league, reason) plus the team's repeated groups. */
export function ChemBreakdown({ slots, squad, chem, lookups }: Props) {
  const t = useT();
  return (
    <section className="gen-chem panel" aria-labelledby="gen-chem-title">
      <h2 id="gen-chem-title" className="gen-h2">{t('components.chem.title')}</h2>
      <div className="gen-table-wrap">
        <table className="gen-table">
          <thead>
            <tr>
              <th scope="col">{t('components.chem.player')}</th>
              <th scope="col">{t('components.chem.chemistry')}</th>
              <th scope="col">{t('components.chem.nation')}</th>
              <th scope="col">{t('components.chem.club')}</th>
              <th scope="col">{t('components.chem.league')}</th>
              <th scope="col">{t('components.chem.reason')}</th>
            </tr>
          </thead>
          <tbody>
            {squad.map((p, i) => <ChemRow key={p.id} slot={slots[i]} player={p} chem={chem.players[i]} />)}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t('components.chem.total')}</th>
              <td className="chem"><b>{chem.total}</b><small>/33</small></td>
              <td colSpan={4} />
            </tr>
          </tfoot>
        </table>
      </div>
      <h3 className="gen-h3">{t('components.chem.repeated')}</h3>
      <TeamCounts chem={chem} lookups={lookups} />
    </section>
  );
}
