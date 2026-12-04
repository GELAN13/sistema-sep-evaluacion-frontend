/** Llamadas a la API de catálogos. */
import axiosClient from '../api/axiosClient';

export const catalogosService = {
  /** Obtiene subsistemas e instituciones. */
  obtener: async () => {
    const { data } = await axiosClient.get('/catalogos');
    return data;
  },
  /** Obtiene el aviso de privacidad vigente. */
  aviso: async () => {
    const { data } = await axiosClient.get('/catalogos/aviso');
    return data.aviso;
  }
};
