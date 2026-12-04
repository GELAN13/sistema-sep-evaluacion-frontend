/** Llamadas a la API de solicitudes. */
import axiosClient from '../api/axiosClient';

export const solicitudesService = {
  /** Registra una solicitud con su documento. */
  registrar: async (datos, archivo, onProgress) => {
    const form = new FormData();
    Object.entries(datos).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== '') {
        form.append(clave, valor);
      }
    });
    form.append('documento', archivo);

    const { data } = await axiosClient.post('/solicitudes', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evento) => {
        if (onProgress && evento.total) {
          onProgress(Math.round((evento.loaded * 100) / evento.total));
        }
      }
    });
    return data;
  },

  /** Consulta una solicitud por folio. */
  consultarFolio: async (folio) => {
    const { data } = await axiosClient.get(`/solicitudes/folio/${encodeURIComponent(folio)}`);
    return data.solicitud;
  },

  /** Lista las solicitudes. */
  listar: async (filtros = {}) => {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(([, valor]) => valor !== '' && valor !== null && valor !== undefined)
    );
    const { data } = await axiosClient.get('/admin/solicitudes', { params });
    return data;
  },

  /** Obtiene el detalle de una solicitud. */
  detalle: async (id) => {
    const { data } = await axiosClient.get(`/admin/solicitudes/${id}`);
    return data.solicitud;
  },

  /** Descarga el documento para previsualizarlo. */
  documento: async (id) => {
    const { data } = await axiosClient.get(`/admin/solicitudes/${id}/documento`, {
      responseType: 'blob'
    });
    return data;
  },

  /** Aprueba una solicitud. */
  aprobar: async (id) => {
    const { data } = await axiosClient.post(`/admin/solicitudes/${id}/aprobar`);
    return data;
  },

  /** Rechaza una solicitud. */
  rechazar: async (id, motivo) => {
    const { data } = await axiosClient.post(`/admin/solicitudes/${id}/rechazar`, { motivo });
    return data;
  },

  /** Obtiene los catálogos del panel. */
  catalogos: async () => {
    const { data } = await axiosClient.get('/admin/solicitudes/catalogos');
    return data;
  },

  /** Lista las solicitudes de reapertura. */
  reaperturas: async () => {
    const { data } = await axiosClient.get('/admin/reaperturas');
    return data.reaperturas;
  },

  /** Autoriza una reapertura. */
  autorizarReapertura: async (id) => {
    const { data } = await axiosClient.post(`/admin/reaperturas/${id}/autorizar`);
    return data;
  },

  /** Rechaza una reapertura. */
  rechazarReapertura: async (id) => {
    const { data } = await axiosClient.post(`/admin/reaperturas/${id}/rechazar`);
    return data;
  }
};
