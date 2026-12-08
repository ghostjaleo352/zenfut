import type { BestTag } from '../../engine/bestPool';

/** Short label drawn over a Best card: which evo made it, or that it is an LTM card at its maximum. */
export function bestTagLabel(tag: BestTag): string {
  if (tag.kind === 'ltm') return 'LTM máx';
  return `Evo: ${tag.evoName}`;
}

/** Longer line of the "Evos y LTM usadas" list: "Lukeba → German Defender (nivel máximo)". */
export function bestTagLine(name: string, tag: BestTag): string {
  if (tag.kind === 'ltm') return `${name} · LTM a su media máxima (${tag.rating})`;
  if (tag.kind === 'elite') return `${name} → evo élite ${tag.evoName} (nivel final)`;
  return `${name} → ${tag.evoName} (nivel máximo)`;
}
