import axiosClient from '../api/axiosClient';

export const solicitudesService = {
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

  consultarFolio: async (folio) => {
    const { data } = await axiosClient.get(`/solicitudes/folio/${encodeURIComponent(folio)}`);
    return data.solicitud;
  },

  listar: async (filtros = {}) => {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(([, valor]) => valor !== '' && valor !== null && valor !== undefined)
    );
    const { data } = await axiosClient.get('/admin/solicitudes', { params });
    return data;
  },

  detalle: async (id) => {
    const { data } = await axiosClient.get(`/admin/solicitudes/${id}`);
    return data.solicitud;
  },

  documento: async (id) => {
    const { data } = await axiosClient.get(`/admin/solicitudes/${id}/documento`, {
      responseType: 'blob'
    });
    return data;
  },

  aprobar: async (id) => {
    const { data } = await axiosClient.post(`/admin/solicitudes/${id}/aprobar`);
    return data;
  },

  rechazar: async (id, motivo) => {
    const { data } = await axiosClient.post(`/admin/solicitudes/${id}/rechazar`, { motivo });
    return data;
  },

  catalogos: async () => {
    const { data } = await axiosClient.get('/admin/solicitudes/catalogos');
    return data;
  },

  reaperturas: async () => {
    const { data } = await axiosClient.get('/admin/reaperturas');
    return data.reaperturas;
  },

  autorizarReapertura: async (id) => {
    const { data } = await axiosClient.post(`/admin/reaperturas/${id}/autorizar`);
    return data;
  },

  rechazarReapertura: async (id) => {
    const { data } = await axiosClient.post(`/admin/reaperturas/${id}/rechazar`);
    return data;
  }
};
