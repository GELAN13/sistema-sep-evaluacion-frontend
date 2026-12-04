/** Roles, permisos y rutas de inicio. */
export const ROLES = {
  PRINCIPAL: 'ROL_PRINCIPAL',
  ADMIN_ACCESOS: 'ADMIN_ACCESOS',
  CONSULTA: 'CONSULTA',
  SUBSISTEMA: 'SUBSISTEMA',
  INSTITUCION: 'INSTITUCION'
};

export const ROLES_INFO = {
  [ROLES.PRINCIPAL]: {
    titulo: 'Administrador principal SEV',
    tituloCorto: 'Administrador SEV',
    descripcion:
      'Administración integral: periodos, instrumento, avisos, cuentas, solicitudes de acceso y consulta de indicadores.',
    rutaInicio: '/sep/dashboard',
    icono: 'shield',
    etiqueta: 'Administrador principal'
  },
  [ROLES.ADMIN_ACCESOS]: {
    titulo: 'Administrador de accesos institucionales',
    tituloCorto: 'Accesos',
    descripcion:
      'Revisión de solicitudes de responsables institucionales, aprobación de accesos y autorización de reaperturas.',
    rutaInicio: '/sep/accesos',
    icono: 'users',
    etiqueta: 'Administrador de accesos'
  },
  [ROLES.CONSULTA]: {
    titulo: 'Consulta de indicadores',
    tituloCorto: 'Consulta',
    descripcion:
      'Consulta general de indicadores por estado, región, municipio, universidad y facultad, con exportación XLSX.',
    rutaInicio: '/sep/dashboard',
    icono: 'chart',
    etiqueta: 'Consulta de indicadores'
  },
  [ROLES.SUBSISTEMA]: {
    titulo: 'Subsistema / Universidad',
    tituloCorto: 'Universidad',
    descripcion:
      'Monitoreo de las facultades y planteles adscritos a la universidad, con comparativas por rubro.',
    rutaInicio: '/subsistema/dashboard',
    icono: 'building',
    etiqueta: 'Subsistema'
  },
  [ROLES.INSTITUCION]: {
    titulo: 'Responsable institucional',
    tituloCorto: 'Institución',
    descripcion:
      'Panel de autoridad educativa, captura del instrumento de siete rubros, evaluación externa y resultados.',
    rutaInicio: '/institucion/panel',
    icono: 'book',
    etiqueta: 'Responsable institucional'
  }
};

export const ROLES_REGISTRABLES = [ROLES.INSTITUCION];

export const ROLES_ADMINISTRATIVOS = [ROLES.PRINCIPAL];
export const ROLES_ACCESOS = [ROLES.PRINCIPAL, ROLES.ADMIN_ACCESOS];
export const ROLES_CONSULTA = [
  ROLES.PRINCIPAL,
  ROLES.CONSULTA,
  ROLES.SUBSISTEMA,
  ROLES.INSTITUCION
];

export const rutaInicioDeRol = (rol) => ROLES_INFO[rol]?.rutaInicio || '/login';

export const varianteRol = {
  [ROLES.PRINCIPAL]: 'guinda',
  [ROLES.ADMIN_ACCESOS]: 'dorado',
  [ROLES.CONSULTA]: 'azul',
  [ROLES.SUBSISTEMA]: 'dorado',
  [ROLES.INSTITUCION]: 'verde'
};
