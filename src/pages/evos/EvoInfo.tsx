import type { DataBundle, Player } from '../../data/types';
import { asksForKeepers, eliteStages, hasStatRequirement, totalPoints } from '../../engine/evolutions';
import { evoIconUrl } from '../../lib/cards/assets';
import { conditionText, MODE_OF, requirementText } from '../../lib/evo/evoText';
import type { EvoEntry } from '../../lib/evo/evoView';
import { RewardList } from '../sbcs/RewardList';
import { useT } from '../../lib/i18n/useT';
import { Rich } from '../../lib/i18n/Rich';

interface Props { entry: EvoEntry; card: Player | null; data: DataBundle }

export function EvoRequirements({ entry, data }: { entry: EvoEntry; data: DataBundle }) {
  const t = useT();
  const std = entry.standard;
  const base = entry.elite ? eliteStages(entry.elite, data.byId)[0] : null;
  return (
    <section className="sbc-card panel" aria-labelledby="evo-req-title">
      <h2 id="evo-req-title" className="gen-h2">{t('evos.info.requirements')}</h2>
      {base && <p className="evo-note"><Rich k="evos.info.onlyCard" params={{ name: base.name, rating: base.rating }} /></p>}
      {std && (
        <ul className="sbc-reqs">
          {std.requirements.map((r) => {
            const req = requirementText(r, data.lookups);
            return (
              <li key={`${r.type}-${r.value}`} className="sbc-req evo-req">
                <span className="sbc-req-dot" aria-hidden="true" />
                <span className="sbc-req-label">{req.label}</span>
                <span className="sbc-req-target">{req.value}</span>
              </li>
            );
          })}
        </ul>
      )}
      {std && hasStatRequirement(std) && !asksForKeepers(std) && <p className="evo-note">{t('evos.info.noKeepers')}</p>}
      {std?.requirements.some((r) => r.type === 'position') && <p className="evo-note">{t('evos.info.mainPosition')}</p>}
    </section>
  );
}

export function EvoUpgrades({ entry, data }: { entry: EvoEntry; data: DataBundle }) {
  const t = useT();
  const stages = entry.elite ? eliteStages(entry.elite, data.byId) : [];
  return (
    <section className="sbc-card panel" aria-labelledby="evo-up-title">
      <h2 id="evo-up-title" className="gen-h2">{t('evos.info.upgrades')} <small>{t('evos.info.totalPoints', { n: totalPoints(entry.points) })}</small></h2>
      <table className="evo-up-table" aria-labelledby="evo-up-title">
        <thead>
          <tr>
            <th scope="col">{t('evos.info.level')}</th><th scope="col">{t('evos.info.points')}</th>
            {entry.standard ? (
              <>
                <th scope="col">{t('evos.info.ratingFc')}<span className="sr-only">{t('evos.info.ratingFcSr')}</span></th>
                <th scope="col">{t('stats.att')}</th><th scope="col">{t('stats.ctl')}</th><th scope="col">{t('stats.def')}</th>
              </>
            ) : <th scope="col">{t('evos.info.card')}</th>}
          </tr>
        </thead>
        <tbody>
          {entry.points.map((pts, i) => (
            <tr key={i}>
              <th scope="row"><span className="sr-only">{t('evos.info.levelSr')}</span>{i + 1}</th>
              <td>{pts}</td>
              {entry.standard
                ? (entry.standard.upgrades[i] ?? []).map((v, j) => <td key={j} className="up">+{v}</td>)
                : <td>{stages[i + 1] ? `${stages[i + 1].name} ${stages[i + 1].rating}` : '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {entry.standard && <p className="evo-note">{t('evos.info.accumulate')}</p>}
    </section>
  );
}

export function EvoHowToEarn({ entry, card, data }: Props) {
  const t = useT();
  return (
    <section className="sbc-card panel" aria-labelledby="evo-earn-title">
      <h2 id="evo-earn-title" className="gen-h2">{t('evos.info.howToEarn')}</h2>
      <ul className="evo-earn">
        {entry.conditions.map((c, i) => {
          const mode = MODE_OF[c.category];
          return (
            <li key={i}>
              {mode && <img src={evoIconUrl(mode.icon)} alt="" width={28} height={28} />}
              <span className="evo-earn-text">
                <span className="evo-earn-mode">{mode?.label ?? c.category}</span>
                {conditionText(c, data.lookups, card)}
              </span>
              <b className="evo-earn-pts">+{c.points}</b>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Side column: requirements, upgrades per level with their point cost, and rewards. */
export function EvoInfo({ entry, data }: { entry: EvoEntry; data: DataBundle }) {
  const t = useT();
  return (
    <div className="evo-info">
      <EvoRequirements entry={entry} data={data} />
      <EvoUpgrades entry={entry} data={data} />
      <RewardList title={t('evos.info.rewards')} rewards={entry.rewards} data={data} />
    </div>
  );
}
