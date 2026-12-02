import { useMemo } from 'react';
import type { DataBundle, FatalPlantilla } from '../../data/types';
import { isTeamBonus } from '../../engine/fatal';
import { BonusArt, rarityBackgrounds } from './BonusArt';
import { bonusStats, bonusTarget } from './fatalText';
import { useT } from '../../lib/i18n/useT';

/** The week's bonuses of one plantilla, each with a visual (card type, crest, league logo, flag or team icon). */
export function BonusList({ plantilla, data }: { plantilla: FatalPlantilla; data: DataBundle }) {
  const t = useT();
  const cardBgOf = useMemo(() => rarityBackgrounds(plantilla.bonuses, data), [plantilla.bonuses, data]);
  return (
    <section className="sbc-card panel" aria-label={t('fatal.bonusList.title')}>
      <h2 className="gen-h2">{t('fatal.bonusList.title')}</h2>
      {plantilla.bonuses.length === 0 ? (
        <p className="sbc-free">{t('fatal.bonusList.none')}</p>
      ) : (
        <ul className="fg-bonus-list">
          {plantilla.bonuses.map((b, i) => (
            // The list is fixed for a plantilla (two identical rows are allowed), so the index is a stable key.
            <li key={i} className={isTeamBonus(b) ? 'team' : 'elem'}>
              <BonusArt bonus={b} data={data} cardBgOf={cardBgOf} />
              <span className="fg-bonus-text">
                <span className="fg-bonus-target">{t(isTeamBonus(b) ? 'fatal.bonusList.toAll' : 'fatal.bonusList.cardsOf', { target: bonusTarget(b, data.lookups) })}</span>
                <span className="fg-bonus-stats">{bonusStats(b)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
