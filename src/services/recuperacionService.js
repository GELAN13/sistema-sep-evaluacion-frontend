/** Llamadas a la API de recuperación de contraseña. */
import axiosClient from '../api/axiosClient';

export const recuperacionService = {
  /** Registra una solicitud pública con el motivo del usuario. */
  solicitar: async (datos) => {
    const { data } = await axiosClient.post('/recuperacion', datos);
    return data;
  },

  /** Consulta el estado de una solicitud por folio. */
  consultarFolio: async (folio) => {
    const { data } = await axiosClient.get(
      `/recuperacion/folio/${encodeURIComponent(folio)}`
    );
    return data.solicitud;
  },

  /** Lista las solicitudes para el panel administrativo. */
  listar: async (filtros = {}) => {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(
        ([, valor]) => valor !== '' && valor !== null && valor !== undefined
      )
    );
    const { data } = await axiosClient.get('/admin/recuperaciones', { params });
    return data;
  },

  /** Aprueba una solicitud y solicita el envío de la contraseña temporal. */
  aprobar: async (id) => {
    const { data } = await axiosClient.post(`/admin/recuperaciones/${id}/aprobar`);
    return data;
  },

  /** Rechaza una solicitud indicando el motivo. */
  rechazar: async (id, motivo) => {
    const { data } = await axiosClient.post(`/admin/recuperaciones/${id}/rechazar`, {
      motivo
    });
    return data;
  }
};

export default recuperacionService;
