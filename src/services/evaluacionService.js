/** Llamadas a la API de evaluación y tablero. */
import axiosClient from '../api/axiosClient';

export const evaluacionService = {
  /** Obtiene el cuestionario del periodo. */
  obtenerCuestionario: async (periodo_id) => {
    const { data } = await axiosClient.get('/evaluacion/cuestionario', {
      params: periodo_id ? { periodo_id } : {}
    });
    return data;
  },

  /** Registra la aceptación del aviso. */
  aceptarAviso: async (aviso_id) => {
    const { data } = await axiosClient.post('/evaluacion/aviso', { aviso_id });
    return data;
  },

  /** Guarda las respuestas del cuestionario. */
  guardarRespuestas: async (respuestas) => {
    const { data } = await axiosClient.post('/evaluacion/respuestas', { respuestas });
    return data;
  },

  /** Registra la evaluación externa. */
  guardarExterna: async (datos) => {
    const { data } = await axiosClient.post('/evaluacion/externa', datos);
    return data;
  },

  /** Cierra el cuestionario. */
  cerrar: async (periodo_id) => {
    const { data } = await axiosClient.post('/evaluacion/cerrar', {
      periodo_id: periodo_id || undefined
    });
    return data;
  },

  /** Solicita la reapertura del cuestionario. */
  solicitarReapertura: async (motivo, periodo_id) => {
    const { data } = await axiosClient.post('/evaluacion/reapertura', {
      motivo,
      periodo_id: periodo_id || undefined
    });
    return data;
  },

  /** Obtiene los resultados del periodo. */
  resultados: async (periodo_id) => {
    const { data } = await axiosClient.get('/evaluacion/resultados', {
      params: periodo_id ? { periodo_id } : {}
    });
    return data;
  },

  /** Obtiene el histórico de evaluaciones. */
  historico: async () => {
    const { data } = await axiosClient.get('/evaluacion/historico');
    return data;
  }
};

export const dashboardService = {
  /** Obtiene los indicadores del tablero. */
  obtener: async (filtros = {}) => {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(
        ([, valor]) => valor !== '' && valor !== null && valor !== undefined
      )
    );
    const { data } = await axiosClient.get('/dashboard', { params });
    return data;
  },

  /** Descarga el tablero en Excel. */
  exportarXlsx: async (filtros = {}) => {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(
        ([, valor]) => valor !== '' && valor !== null && valor !== undefined
      )
    );
    const { data } = await axiosClient.get('/dashboard/exportar.xlsx', {
      params,
      responseType: 'blob'
    });
    return data;
  }
};
