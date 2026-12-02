/** The Spanish texts: the source dictionary (and the default language). One file per area of the app. */
import { common, shell } from './shell';
import { settings } from './settings';
import { components, stats } from './components';
import { home, players } from './players';
import { draft, objectives } from './objectives';
import { sbc } from './sbc';
import { rewards } from './rewards';

export const es = { common, shell, settings, stats, components, home, players, objectives, draft, sbc, rewards };

/** Shape every other language must have (see ../en). */
export type Messages = typeof es;
