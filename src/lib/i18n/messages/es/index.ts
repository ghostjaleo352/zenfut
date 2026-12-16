/** The Spanish texts: the source dictionary (and the default language). One file per area of the app. */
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

export const es = { common, shell, settings, stats, components, home, players, objectives, draft, badges, sbc, rewards, ltm, evos, generator, fatal, guide, higherLower };

/** Shape every other language must have (see ../en). */
export type Messages = typeof es;
