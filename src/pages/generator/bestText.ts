import type { BestTag } from '../../engine/bestPool';
import { t } from '../../lib/i18n';

/** Short label drawn over a Best card: which evo made it, or that it is an LTM card at its maximum. */
export function bestTagLabel(tag: BestTag): string {
  if (tag.kind === 'ltm') return t('fatal.best.ltmTag');
  return t('fatal.best.evoTag', { evo: tag.evoName });
}

/** Longer line of the "Evos y LTM usadas" list: "Lukeba → German Defender (nivel máximo)". */
export function bestTagLine(name: string, tag: BestTag): string {
  if (tag.kind === 'ltm') return t('fatal.best.ltmLine', { name, rating: tag.rating });
  if (tag.kind === 'elite') return t('fatal.best.eliteLine', { name, evo: tag.evoName });
  return t('fatal.best.evoLine', { name, evo: tag.evoName });
}

/** Notice above the Best tiles while some plantillas are missing: being generated now, or waiting for the next daily update. */
export function bestProgressNotice(done: number, total: number, computing: boolean): string {
  return computing
    ? t('fatal.best.generating', { done, total })
    : t('fatal.best.waiting', { left: total - done, total });
}
