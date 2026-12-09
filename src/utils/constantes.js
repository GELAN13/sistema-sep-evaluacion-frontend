/** Constantes de estados y títulos. */
export const TITULOS = ['Lic.', 'Ing.', 'Mtro.', 'Mtra.', 'Dr.', 'Dra.'];

export const ESTADOS_SOLICITUD = {
  PENDIENTE: { etiqueta: 'Pendiente', variante: 'proceso' },
  APROBADA: { etiqueta: 'Aprobada', variante: 'excelente' },
  RECHAZADA: { etiqueta: 'Rechazada', variante: 'critico' }
};

export const ESTADOS_RECUPERACION = {
  PENDIENTE: { etiqueta: 'En revisión', variante: 'proceso' },
  APROBADA: { etiqueta: 'Contraseña enviada', variante: 'excelente' },
  RECHAZADA: { etiqueta: 'Rechazada', variante: 'critico' }
};

export const ESTADOS_PERIODO = {
  PLANEADO: { etiqueta: 'Planeado', variante: 'neutral' },
  ABIERTO: { etiqueta: 'Abierto', variante: 'excelente' },
  CERRADO: { etiqueta: 'Cerrado', variante: 'critico' }
};

export const ESTADOS_CUESTIONARIO = {
  SIN_INICIAR: { etiqueta: 'Sin iniciar', variante: 'neutral' },
  EN_CAPTURA: { etiqueta: 'En captura', variante: 'proceso' },
  ABIERTO: { etiqueta: 'Abierto', variante: 'proceso' },
  REABIERTO: { etiqueta: 'Reabierto', variante: 'dorado' },
  CERRADO: { etiqueta: 'Cerrado', variante: 'excelente' }
};
