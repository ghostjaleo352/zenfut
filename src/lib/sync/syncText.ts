import type { SyncState } from './cloudSync';
import { formatDate, t } from '../i18n';

const TIME: Intl.DateTimeFormatOptions = { dateStyle: 'short', timeStyle: 'short' };

/** One line for the sync panel, in the interface language. */
export function syncStatusText(state: SyncState): string {
  switch (state.status) {
    case 'off': return t('settings.sync.status.off');
    case 'idle': return t('settings.sync.status.idle');
    case 'syncing': return t(state.lastSync ? 'settings.sync.status.syncing' : 'settings.sync.status.syncingFirst');
    case 'ok': return state.lastSync ? t('settings.sync.status.okAt', { when: formatDate(new Date(state.lastSync), TIME) }) : t('settings.sync.status.ok');
    case 'offline': return t('settings.sync.status.offline');
    case 'badcode': return t('settings.sync.status.badcode');
    case 'error': return t('settings.sync.status.error');
  }
}
