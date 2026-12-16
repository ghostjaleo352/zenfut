/** The English texts (UK spelling). Typed with the Spanish shape: a missing or extra key does not compile. */
import type { Messages } from '../es';
import { common, shell } from './shell';
import { settings } from './settings';
import { components, stats } from './components';
import { home, players } from './players';
import { badges, draft, objectives } from './objectives';
import { sbc } from './sbc';
import { rewards } from './rewards';
import { evos, ltm } from './evos';
import { generator } from './generator';
import { fatal } from './fatal';
import { guide } from './guide';
import { higherLower } from './higherLower';

export const en: Messages = { common, shell, settings, stats, components, home, players, objectives, draft, badges, sbc, rewards, ltm, evos, generator, fatal, guide, higherLower };
