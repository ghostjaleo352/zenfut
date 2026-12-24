/** App frame: navigation, title bar, sidebar, loading states, shared buttons. */
export const common = {
  cancel: 'Cancelar',
  close: 'Cerrar',
  back: 'Volver',
  loading: 'Cargando…',
};

export const shell = {
  nav: {
    home: 'Inicio',
    players: 'Jugadores',
    generator: 'Generador',
    sbcs: 'SBCs',
    objectives: 'Objetivos',
    ltm: 'Cartas LTM',
    evos: 'Evoluciones',
    draft: 'Draft',
    badges: 'Special Badges',
    higherlower: 'Higher / Lower',
    settings: 'Configuración',
  },
  navShort: {
    ltm: 'LTM',
    evos: 'Evos',
    settings: 'Ajustes',
  },
  sidebar: {
    label: 'Apartados',
    refreshTitle: 'Busca ahora datos nuevos en el servidor del juego (además de las búsquedas programadas)',
    refreshing: 'Buscando novedades…',
    refresh: 'Actualizar datos',
    footTitle: 'Abrir Configuración › Actualizaciones',
  },
  titlebar: {
    minimize: 'Minimizar',
    restore: 'Restaurar',
    maximize: 'Maximizar',
    close: 'Cerrar',
    zoom: 'Zoom {percent} %',
  },
  app: {
    loadError: 'Error al cargar los datos: {error}',
    loading: 'Cargando datos de ZENFUT…',
    reload: 'Datos nuevos · recargar',
    updateFailed: 'No se pudo actualizar: {error}',
    dataDate: 'Datos del {date}',
    fileFailed: 'No se pudo cargar {file} ({status})',
  },
  appUpdate: {
    label: 'Versión nueva de la app',
    downloading: 'Descargando la versión {version}… {percent} %',
    ready: 'La versión {version} está lista.',
    now: 'Actualizar ahora',
    onQuit: 'Al cerrar la app',
    willInstall: 'Se instalará al cerrar la app.',
    installing: 'Instalando la versión {version}… la app se abrirá sola.',
    failed: 'No se pudo instalar. Vuelve a intentarlo.',
  },
};
