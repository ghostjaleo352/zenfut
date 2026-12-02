/** The Spanish texts: the source dictionary (and the default language). One file per area of the app. */
import { common, shell } from './shell';
import { settings } from './settings';
import { components, stats } from './components';

export const es = { common, shell, settings, stats, components };

/** Shape every other language must have (see ../en). */
export type Messages = typeof es;
