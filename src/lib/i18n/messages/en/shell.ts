import type { Messages } from '../es';

export const common: Messages['common'] = {
  cancel: 'Cancel',
  close: 'Close',
  back: 'Back',
  loading: 'Loading…',
};

export const shell: Messages['shell'] = {
  nav: {
    home: 'Home',
    players: 'Players',
    generator: 'Generator',
    sbcs: 'SBCs',
    objectives: 'Objectives',
    ltm: 'LTM cards',
    evos: 'Evolutions',
    draft: 'Draft',
    badges: 'Special Badges',
    higherlower: 'Higher / Lower',
    settings: 'Settings',
  },
  navShort: {
    ltm: 'LTM',
    evos: 'Evos',
    settings: 'Settings',
  },
  sidebar: {
    label: 'Sections',
    refreshTitle: 'Check the game server for new data now (on top of the scheduled checks)',
    refreshing: 'Checking for news…',
    refresh: 'Update data',
    footTitle: 'Open Settings › Updates',
  },
  titlebar: {
    minimize: 'Minimise',
    restore: 'Restore',
    maximize: 'Maximise',
    close: 'Close',
    zoom: 'Zoom {percent}%',
  },
  app: {
    loadError: 'Error loading the data: {error}',
    loading: 'Loading ZENFUT data…',
    reload: 'New data · reload',
    updateFailed: 'Could not update: {error}',
    dataDate: 'Data from {date}',
    fileFailed: 'Could not load {file} ({status})',
  },
  appUpdate: {
    label: 'New app version',
    downloading: 'Downloading version {version}… {percent}%',
    ready: 'Version {version} is ready.',
    now: 'Update now',
    onQuit: 'When I close the app',
    willInstall: 'It will be installed when you close the app.',
    installing: 'Installing version {version}… the app will reopen by itself.',
    failed: 'It could not be installed. Try again.',
  },
};
