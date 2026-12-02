import type { Formation } from '../../data/types';
import { MAX_TEAM_CHEM } from '../../engine/chemistry';
import { isTeamBonus, meetsTeamBonus } from '../../engine/fatal';
import type { GeneratorInput, SquadOption } from '../../engine/optimizer';
import { formatSigned } from '../../lib/generator/generatorForm';
import { formatPct, teamBonusText } from '../../lib/generator/generatorView';
import { useT } from '../../lib/i18n/useT';
import { formatNumber } from '../../lib/i18n';

const MODE_LABELS = { sim: 'Fatal Sim', myclub: 'Fatal My Club' } as const;

interface Props {
  option: SquadOption;
  input: GeneratorInput;
  /** Formation of the squad; picked automatically when input.formation is null. */
  formation: Formation;
  formationsTried: number;
}

interface RateProps { tone: 'win' | 'draw' | 'loss'; label: string; value: number }

const Rate = ({ tone, label, value }: RateProps) => (
  <div className={`gen-rate ${tone}`}>
    <dt>{label}</dt>
    <dd>{formatPct(value)}</dd>
  </div>
);

/** Win / draw / loss as one proportional bar with the three percentages under it. */
function Rates({ stats }: { stats: SquadOption['stats'] }) {
  const t = useT();
  const pct = (v: number) => `${Math.max(0, v) * 100}%`;
  return (
    <div className="gen-stat gen-wdlbox">
      <div className="gen-wdl-bar" aria-hidden="true">
        <span className="win" style={{ width: pct(stats.win) }} />
        <span className="draw" style={{ width: pct(stats.draw) }} />
        <span className="loss" style={{ width: pct(stats.loss) }} />
      </div>
      <dl className="gen-rates">
        <Rate tone="win" label={t('generator.summary.wins')} value={stats.win} />
        <Rate tone="draw" label={t('generator.summary.draws')} value={stats.draw} />
        <Rate tone="loss" label={t('generator.summary.losses')} value={stats.loss} />
      </dl>
    </div>
  );
}

/** "+3 / 0 / +1" style stats of a bonus (ATA / CON / DEF). */
const statsText = (b: { att: number; ctl: number; def: number }) => `${formatSigned(b.att)} / ${formatSigned(b.ctl)} / ${formatSigned(b.def)}`;

/** Team bonuses of the run and whether this squad meets them. */
function TeamBonuses({ option, input }: { option: SquadOption; input: GeneratorInput }) {
  const t = useT();
  const team = input.bonuses.filter(isTeamBonus);
  if (!team.length) return null;
  return (
    <ul className="gen-stat gen-team-list" aria-label={t('generator.summary.teamBonuses')}>
      {team.map((b, i) => {
        const ok = meetsTeamBonus(option.players, b);
        return (
          // The list is fixed for a run (two identical rows are allowed), so the index is a stable key.
          <li key={i} className={ok ? 'ok' : 'off'}>
            <span aria-hidden="true">{ok ? '✓' : '✗'}</span>
            <span>
              <b>{teamBonusText(b)}</b> <small>{t('stats.att')}/{t('stats.ctl')}/{t('stats.def')} {statsText(b)}</small>
              <span className="sr-only">{t(ok ? 'generator.summary.met' : 'generator.summary.notMet')}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Totals for the squad: formation, chemistry, team rating, win / draw / loss rates, team bonuses, mode and rival level. */
export function SummaryPanel({ option, input, formation, formationsTried }: Props) {
  const t = useT();
  const full = option.chemistry >= MAX_TEAM_CHEM;
  const auto = input.formation === null;
  return (
    <section className="gen-summary" aria-label={t('generator.summary.label')}>
      <div className="gen-tiles">
        <div className="gen-tile" title={auto ? t('generator.summary.bestOf', { n: formationsTried }) : undefined}>
          <span className="gen-stat-label">{t('generator.form.formation')}</span>
          <b className="gen-stat-num">{formation.name}</b>
        </div>
        <div className="gen-tile">
          <span className="gen-stat-label">{t('components.chem.chemistry')}</span>
          <b className={`gen-stat-num${full ? ' ok' : ' warn'}`}>{option.chemistry}<small>/{MAX_TEAM_CHEM}</small></b>
        </div>
        <div className="gen-tile">
          <span className="gen-stat-label">{t('players.rating')}</span>
          <b className="gen-stat-num">{option.rating}</b>
        </div>
      </div>
      <Rates stats={option.stats} />
      <TeamBonuses option={option} input={input} />
      <div className="gen-stat gen-meta">
        <span><em>{t('generator.form.mode')}</em> {MODE_LABELS[input.mode]} · <em>{t('generator.summary.rival')}</em> {t('generator.summary.rivalCards', { max: input.opponentMaxOvr })}{input.opponentMaxOvr >= 99 ? t('generator.summary.all') : ''}</span>
        <span>
          <em>{t('generator.summary.margin')}</em> {t(input.mode === 'sim' ? 'generator.summary.goalsPerMatch' : 'generator.summary.pointsPerMatch', { n: `${option.stats.margin >= 0 ? '+' : ''}${formatNumber(option.stats.margin, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` })}
        </span>
        <span className="gen-muted">
          {t('generator.summary.matches', { n: formatNumber(option.stats.matches) })}{auto ? t('generator.summary.bestOfShort', { n: formationsTried }) : ''}
        </span>
      </div>
      <p className="gen-legend">
        <i className="gen-diamonds"><i className="on" /><i className="on" /><i /></i>
        {t('generator.summary.legendChem')} · <b className="att">{t('stats.att')}</b> <b className="ctl">{t('stats.ctl')}</b> <b className="def">{t('stats.def')}</b> {t('generator.summary.legendDuel')}
      </p>
    </section>
  );
}
