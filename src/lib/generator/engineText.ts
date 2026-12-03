import { getLocale, t, type TKey } from '../i18n';

/**
 * The squad optimizer (engine/optimizer*.ts) runs in workers and in the daily job, and its progress phases, notes and
 * "no squad" messages are Spanish text — also stored as they are in the precomputed Fatal / Best squads. The page
 * shows them through engineLabel(), which rewrites the known wordings in the interface language and leaves any other
 * text unchanged.
 */

type Rule = readonly [RegExp, (m: RegExpExecArray) => string];

const fixed = (key: TKey): ((m: RegExpExecArray) => string) => () => t(key);
const exact = (spanishKey: TKey): RegExp => new RegExp(`^${t(spanishKey, undefined, 'es').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

function outOfPosition(list: string): string {
  return list.split(/, (?=[^,]+ \()/).map((item) => {
    const m = /^(.*) \((\S+) jugando de (\S+)\)$/.exec(item);
    return m ? t('generator.engine.playingAs', { name: m[1], pos: m[2], slot: m[3] }) : item;
  }).join(', ');
}

let rules: readonly Rule[] | null = null;

function buildRules(): readonly Rule[] {
  const simple: TKey[] = [
    'generator.engine.rivals', 'generator.engine.tryFormations', 'generator.engine.prepare', 'generator.engine.optimizeFormations',
    'generator.engine.optimize', 'generator.engine.done', 'generator.engine.noFormation', 'generator.engine.noLockedSquad',
    'generator.engine.noSquad', 'generator.engine.notStarted',
  ];
  return [
    ...simple.map((key): Rule => [exact(key), fixed(key)]),
    [/^Probando cambios de una y dos cartas contra (\d+) rivales$/, (m) => t('generator.engine.swaps12', { n: m[1] })],
    [/^Validando contra (\d+) rivales$/, (m) => t('generator.engine.validate', { n: m[1] })],
    [/^Probando cambios de 3, 4 y 5 cartas contra (\d+) rivales$/, (m) => t('generator.engine.swaps345', { n: m[1] })],
    [/^Con tus jugadores fijos no se llega a química 33: la más alta que se encontró es (\d+)\.$/, (m) => t('generator.engine.lockedChem', { n: m[1] })],
    [/^Fuera de posición: (.*)\.$/, (m) => t('generator.engine.outOfPosition', { list: outOfPosition(m[1]) })],
    [/^No se encontró una plantilla con química 33 y como máximo (\d+) iconos\.$/, (m) => t('generator.engine.maxIcons', { n: m[1] })],
    [/^Ninguna carta con valoración (\d+)–(\d+) puede jugar de (\S+)\.$/, (m) => t('generator.engine.noCardFor', { min: m[1], max: m[2], slot: m[3] })],
  ];
}

/** An optimizer text in the interface language (unknown texts as they are). */
export function engineLabel(spanish: string): string {
  if (getLocale() === 'es') return spanish;
  rules ??= buildRules();
  for (const [re, render] of rules) {
    const m = re.exec(spanish);
    if (m) return render(m);
  }
  return spanish;
}
