/** The Spanish texts: the source dictionary (and the default language). One file per area of the app. */
import { common, shell } from './shell';
import { settings } from './settings';
import { components, stats } from './components';
import { home, players } from './players';

export const es = { common, shell, settings, stats, components, home, players };

/** Shape every other language must have (see ../en). */
export type Messages = typeof es;
