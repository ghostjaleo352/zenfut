import type { Lookups, ObjectivePackCondition, ObjectiveTask, SbcCondition } from '../../data/types';
import { clubUrl, leagueUrl, nationUrl } from '../cards/assets';
import { conditionText, type ConditionText } from '../sbc/sbcText';
import { t, tn, type TKey, type TPluralKey } from '../i18n';

/** Task categories with their own title; any other shows its id in capitals. */
const TITLED = new Set([
  'draft', 'draftEasy', 'draftGoals', 'draftAssists', 'draftCleanSheets', 'pack', 'packAny',
  'fatalMyClubWins', 'fatalMyClubDuels', 'fatalDraftDuels', 'fatalSimWins', 'fatalSimDuels',
]);

/** Title of a task by its category, as the game groups them ("DRAFT · BUILDER", "SOBRES"…), in the interface language. */
export const taskTitle = (category: string): string =>
  (TITLED.has(category) ? t(`objectives.taskTitles.${category}` as TKey) : category.toUpperCase());

const OPS = new Set(['min', 'max', 'exactly']);
const COUNTED = new Set(['chemistry', 'nations', 'leagues', 'clubs', 'colors', 'same_club', 'same_nation', 'same_league']);

const nameOf = (table: Lookups['nations'], id: string) => table[id]?.name ?? `#${id}`;
const rarityName = (lookups: Lookups, id: string) => lookups.rarities[id]?.name ?? id;

/** One draft condition of a task, short like the game shows it: "Serie A: mín. 8", "Cartas 91+: mín. 2", "Química: mín. 30". */
export function objectiveConditionText(c: SbcCondition, lookups: Lookups): ConditionText {
  const attr = c.attr ?? '';
  const op = c.op ?? '';
  const target = `${OPS.has(op) ? t(`objectives.op.${op}` as TKey) : op} ${c.value ?? ''}`.trim();
  if (COUNTED.has(c.type)) return { label: t(`objectives.count.${c.type}` as TKey), target, icon: null };
  switch (c.type) {
    case 'nation': return { label: nameOf(lookups.nations, attr), target, icon: nationUrl(Number(attr)) };
    case 'league': return { label: nameOf(lookups.leagues, attr), target, icon: leagueUrl(Number(attr)) };
    case 'club': return { label: nameOf(lookups.clubs, attr), target, icon: clubUrl(Number(attr)) };
    case 'player_rating': return { label: t('objectives.cardsRated', { rating: attr }), target, icon: null };
    case 'position': return { label: t('objectives.position', { pos: attr }), target, icon: null };
    case 'color': return { label: rarityName(lookups, attr), target, icon: null };
    default: return conditionText(c, lookups);
  }
}

/** "de España", "de la liga Serie A", "de Real Madrid", "en posición CAM"; null for a type without wording. */
function whoPhrase(c: SbcCondition, lookups: Lookups): string | null {
  const attr = c.attr ?? '';
  switch (c.type) {
    case 'nation': return t('objectives.who.nation', { name: nameOf(lookups.nations, attr) });
    case 'league': return t('objectives.who.league', { name: nameOf(lookups.leagues, attr) });
    case 'club': return t('objectives.who.club', { name: nameOf(lookups.clubs, attr) });
    case 'position': return t('objectives.who.position', { pos: attr });
    case 'color': return t('objectives.who.color', { name: rarityName(lookups, attr) });
    default: return null;
  }
}

/** " con jugadores de España" / " con al menos 6 jugadores de España"; '' when the task has no filter. */
function withFilter(task: ObjectiveTask, lookups: Lookups): string {
  const c = task.condition;
  const who = c && whoPhrase(c, lookups);
  if (!c || !who) return '';
  const noun = c.type === 'color' ? 'card' : 'player';
  const n = c.value ?? 1;
  const nouns = t(`objectives.bare.${noun}`);
  if (c.op === 'max') return t('objectives.filter.atMost', { what: tn(`objectives.nouns.${noun}`, n), who });
  return n <= 1 ? t('objectives.filter.all', { nouns, who }) : t('objectives.filter.atLeast', { n, nouns, who });
}

/** One pack filter ("club" + "1745") → words, e.g. "de Como", "de media 83+", "CM"; `after` = it follows the noun. */
function packPart(type: string, attr: string, lookups: Lookups): { text: string; after: boolean } {
  switch (type) {
    case 'position': return { text: attr, after: false };
    case 'rating': return { text: t('objectives.pack.rating', { rating: attr }), after: true };
    case 'club': return { text: t('objectives.pack.from', { name: nameOf(lookups.clubs, attr) }), after: true };
    case 'nation': return { text: t('objectives.pack.from', { name: nameOf(lookups.nations, attr) }), after: true };
    case 'league': return { text: t('objectives.pack.fromLeague', { name: nameOf(lookups.leagues, attr) }), after: true };
    default: return { text: attr ? `${type} ${attr}` : '', after: false };
  }
}

/** "una carta World POTM Nominee CAM de Como": what one pack must contain. */
export function packConditionText(c: ObjectivePackCondition, lookups: Lookups): string {
  const parts = [c.type1 && packPart(c.type1, c.attr1, lookups), c.type2 && packPart(c.type2, c.attr2, lookups)]
    .filter((p): p is { text: string; after: boolean } => Boolean(p && p.text));
  // Card type and position read as adjectives of "carta" / "card"; the rest ("de media 83+", "de Como") follow it.
  const kind = [c.color ? rarityName(lookups, c.color) : '', ...parts.filter((p) => !p.after).map((p) => p.text)].filter(Boolean).join(' ');
  const noun = tn('objectives.pack.cards', c.amount, { kind: kind ? ` ${kind}` : '' });
  return [noun, ...parts.filter((p) => p.after).map((p) => p.text)].join(' ');
}

const SENTENCES: Readonly<Record<string, TPluralKey>> = {
  draftGoals: 'objectives.sentences.goals',
  draftAssists: 'objectives.sentences.assists',
  draftCleanSheets: 'objectives.sentences.cleanSheets',
  fatalMyClubWins: 'objectives.sentences.myClubWins',
  fatalMyClubDuels: 'objectives.sentences.myClubDuels',
  fatalDraftDuels: 'objectives.sentences.draftDuels',
  fatalSimWins: 'objectives.sentences.simWins',
  fatalSimDuels: 'objectives.sentences.simDuels',
};

/** The sentence that explains a task in the interface language (the game ships empty descriptions). */
export function taskSentence(task: ObjectiveTask, lookups: Lookups): string {
  const n = task.needed;
  switch (task.category) {
    case 'draft':
    case 'draftEasy':
      return tn('objectives.sentences.draft', n);
    case 'pack':
    case 'packAny': {
      const wants = task.packConditions.map((c) => packConditionText(c, lookups)).join(t('objectives.pack.and'));
      const where = t(task.category === 'pack' ? 'objectives.pack.inPack' : 'objectives.pack.inAnyPack');
      const times = n > 1 ? t('objectives.pack.times', { n }) : '';
      return t('objectives.pack.sentence', { where, wants: wants || t('objectives.pack.anyCard'), times });
    }
    default: {
      const key = SENTENCES[task.category];
      return key ? tn(key, n, { filter: withFilter(task, lookups) }) : taskTitle(task.category);
    }
  }
}
