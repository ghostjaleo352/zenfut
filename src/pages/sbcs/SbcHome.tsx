import type { DataBundle } from '../../data/types';
import { apartadoItems, isNewSeen, newestFirst, previewRewards } from '../../lib/sbc/sbcBrowse';
import type { Apartado } from '../../lib/sbc/sbcSections';
import { RewardArt } from './RewardArt';
import { useT } from '../../lib/i18n/useT';

const COLLAGE_SIDE = 122;
const COLLAGE_MID = 156;

interface Props { apartados: readonly Apartado[]; data: DataBundle; now: number; onOpen: (key: Apartado['key']) => void }

/** The four apartados (Jugadores, Ligas, Mejoras, Sueltos) as big boxes, two per row: the newest rewards and the numbers. */
export function SbcHome({ apartados, data, now, onOpen }: Props) {
  const t = useT();
  return (
    <ul className="sbcb-home">
      {apartados.map((a) => {
        const items = newestFirst(apartadoItems(a), data.firstSeen);
        const fresh = items.filter((it) => isNewSeen(data.firstSeen, it.seenKey, now)).length;
        const rewards = previewRewards(items, 3, data.firstSeen);
        const groups = a.sections.filter((s) => s.group).length;
        return (
          <li key={a.key}>
            <div className={`sbcb-apt sbcb-apt-${a.key}`}>
              <button type="button" className="sbcb-hit" aria-label={t('sbc.browse.openApartado', { name: a.title, n: a.sbcCount })} onClick={() => onOpen(a.key)} />
              {fresh > 0 && <span className="sbcb-new" aria-hidden="true">NEW</span>}
              <div className="sbcb-collage" aria-hidden="true">
                {rewards.map((r, i) => (
                  <span key={`${r.type}-${i}`} className={`sbcb-collage-item n${i}`}>
                    <RewardArt reward={r} data={data} cardWidth={i === 0 ? COLLAGE_MID : COLLAGE_SIDE} />
                  </span>
                ))}
              </div>
              <div className="sbcb-apt-info">
                <h2 className="sbcb-apt-title">{a.title}</h2>
                <dl className="sbcb-apt-facts">
                  {a.key !== 'loose' && <div><dt>{t('sbc.browse.groups')}</dt><dd>{groups}</dd></div>}
                  <div><dt>{t('sbc.browse.sbcs')}</dt><dd>{a.sbcCount}</dd></div>
                  <div><dt>{t('sbc.browse.fresh')}</dt><dd>{fresh}</dd></div>
                </dl>
                {items[0] && <p className="sbcb-apt-latest"><span>{t('sbc.browse.latest')}</span> {items[0].sbc ? items[0].sbc.name : items[0].section.title}</p>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
