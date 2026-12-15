/** Escala, módulos y utilidades de evaluación. */
export const ESCALA = [
  {
    valor: 1,
    etiqueta: 'Inexistente o no documentado',
    corta: 'Inexistente',
    significado:
      'La IES no cuenta con normatividad, lineamientos, procesos o prácticas institucionales (formales o informales) relacionadas con el indicador.'
  },
  {
    valor: 2,
    etiqueta: 'Existe parcialmente',
    corta: 'Parcial',
    significado:
      'La IES cuenta con documentos (normatividad, lineamientos, programas) en proceso de elaboración; o bien, en cuanto al proceso existen iniciativas aisladas o esfuerzos informales.'
  },
  {
    valor: 3,
    etiqueta: 'Diseñado y existe formalmente',
    corta: 'Diseñado',
    significado:
      'La IES cuenta con normatividad, políticas o programas aprobados de manera oficial (reglamentos, manuales, planes, protocolos), y su aplicación operativa se encuentra en una primera etapa no sistemática; o bien, se encuentra en fase de planeación o pilotaje.'
  },
  {
    valor: 4,
    etiqueta: 'Implementado y opera sistemáticamente',
    corta: 'Implementado',
    significado:
      'Los procesos se ejecutan de forma regular, coordinada y con asignación de recursos. Existe evidencia operativa (actas, padrones, reportes, bitácoras, registros continuos) que comprueba que el lineamiento o proceso funciona en la cotidianidad de la IES.'
  },
  {
    valor: 5,
    etiqueta: 'Evaluado y en mejora continua',
    corta: 'Mejora continua',
    significado:
      'Además de operar sistemáticamente, el proceso opera en su totalidad y cuenta con mecanismos de seguimiento. La institución cuenta con evidencia documental de que el proceso se mide con indicadores, es evaluado periódicamente y sus hallazgos generan planes de acción, actualización o mejora continua.'
  }
];

export const MODULOS_META = {
  1: { icono: 'shield', color: '#7A1C33', clave: 'gobernanza' },
  2: { icono: 'book', color: '#B38E5D', clave: 'academico' },
  3: { icono: 'award', color: '#4B5563', clave: 'investigacion' },
  4: { icono: 'users', color: '#0F766E', clave: 'vinculacion' },
  5: { icono: 'user', color: '#1D4ED8', clave: 'inclusion' },
  6: { icono: 'chart', color: '#9A3412', clave: 'evaluacion' },
  7: { icono: 'external', color: '#6D28D9', clave: 'innovacion' },
  8: { icono: 'external', color: '#0F766E', clave: 'externa' }
};

export const NOMBRES_MODULO = {
  1: 'Gobernanza',
  2: 'Desarrollo académico',
  3: 'Investigación',
  4: 'Vinculación',
  5: 'Inclusión y equidad',
  6: 'Evaluación y mejora',
  7: 'Innovación',
  8: 'Evaluación externa'
};

export const nombreCortoModulo = (id, alterno = '') => NOMBRES_MODULO[id] || alterno;

export const metaModulo = (id) =>
  MODULOS_META[id] || { icono: 'chart', color: '#7A1C33', clave: 'rubro' };

export const calificarPromedio = (valor) => {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) {
    return { etiqueta: 'Pendiente', clase: 'pendiente' };
  }
  const numero = Number(valor);
  if (numero >= 4.5) return { etiqueta: 'Excelente', clase: 'excelente' };
  if (numero >= 4) return { etiqueta: 'Bueno', clase: 'bueno' };
  if (numero >= 3) return { etiqueta: 'En proceso', clase: 'proceso' };
  return { etiqueta: 'Área de mejora', clase: 'critico' };
};
