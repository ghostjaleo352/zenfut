import type { Lookups, Player } from '../../data/types';
import { eliteStages } from '../../engine/evolutions';
import { requirementText } from './evoText';
import type { EvoEntry } from './evoView';
import { t } from '../../lib/i18n';

export interface RequirementChip { label: string; value: string }

/** Every requirement of the evo as label/value (elite evos: the one fixed card that can do it). */
export function requirementChips(entry: EvoEntry, lookups: Lookups, byId: ReadonlyMap<string, Player>): RequirementChip[] {
  if (entry.standard) return entry.standard.requirements.map((r) => requirementText(r, lookups));
  const base = entry.elite ? eliteStages(entry.elite, byId)[0] : undefined;
  return base ? [{ label: t('evos.card'), value: `${base.name} ${base.rating}` }] : [];
}

export interface LevelLine { level: number; points: number; parts: string[] }

/** Upgrade columns of a standard evo level: [+OVR and 6 FC stats, +Attack, +Control, +Defense]. */
const upgradeLabels = (): readonly string[] => [t('evos.upgradeLabels.ratingFc'), t('stats.att'), t('stats.ctl'), t('stats.def')];

/** What each level gives: its non-zero stat upgrades (standard) or the card it turns into (elite). */
export function levelLines(entry: EvoEntry, byId: ReadonlyMap<string, Player>): LevelLine[] {
  const stages = entry.elite ? eliteStages(entry.elite, byId) : [];
  const labels = upgradeLabels();
  return entry.points.map((points, i) => {
    if (entry.standard) {
      const parts = (entry.standard.upgrades[i] ?? []).flatMap((v, j) => (v > 0 ? [`+${v} ${labels[j] ?? ''}`.trim()] : []));
      return { level: i + 1, points, parts };
    }
    const next = stages[i + 1];
    return { level: i + 1, points, parts: [next ? `${next.name} ${next.rating}` : '—'] };
  });
}
