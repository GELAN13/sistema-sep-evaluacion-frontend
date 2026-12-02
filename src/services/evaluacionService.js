import axiosClient from '../api/axiosClient';

export const evaluacionService = {
  obtenerCuestionario: async (periodo_id) => {
    const { data } = await axiosClient.get('/evaluacion/cuestionario', {
      params: periodo_id ? { periodo_id } : {}
    });
    return data;
  },

  aceptarAviso: async (aviso_id) => {
    const { data } = await axiosClient.post('/evaluacion/aviso', { aviso_id });
    return data;
  },

  guardarRespuestas: async (respuestas) => {
    const { data } = await axiosClient.post('/evaluacion/respuestas', { respuestas });
    return data;
  },

  guardarExterna: async (datos) => {
    const { data } = await axiosClient.post('/evaluacion/externa', datos);
    return data;
  },

  cerrar: async (periodo_id) => {
    const { data } = await axiosClient.post('/evaluacion/cerrar', {
      periodo_id: periodo_id || undefined
    });
    return data;
  },

  solicitarReapertura: async (motivo, periodo_id) => {
    const { data } = await axiosClient.post('/evaluacion/reapertura', {
      motivo,
      periodo_id: periodo_id || undefined
    });
    return data;
  },

  resultados: async (periodo_id) => {
    const { data } = await axiosClient.get('/evaluacion/resultados', {
      params: periodo_id ? { periodo_id } : {}
    });
    return data;
  },

  historico: async () => {
    const { data } = await axiosClient.get('/evaluacion/historico');
    return data;
  }
};

export const dashboardService = {
  obtener: async (filtros = {}) => {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(
        ([, valor]) => valor !== '' && valor !== null && valor !== undefined
      )
    );
    const { data } = await axiosClient.get('/dashboard', { params });
    return data;
  },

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
