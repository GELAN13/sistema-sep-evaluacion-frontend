import axiosClient from '../api/axiosClient';

export const periodosService = {
  listar: async () => {
    const { data } = await axiosClient.get('/admin/periodos');
    return data.periodos;
  },
  crear: async (datos) => {
    const { data } = await axiosClient.post('/admin/periodos', datos);
    return data;
  },
  abrir: async (id) => {
    const { data } = await axiosClient.post(`/admin/periodos/${id}/abrir`);
    return data;
  },
  cerrar: async (id) => {
    const { data } = await axiosClient.post(`/admin/periodos/${id}/cerrar`);
    return data;
  },
  aviso: async () => {
    const { data } = await axiosClient.get('/admin/aviso');
    return data.aviso;
  },
  publicarAviso: async (datos) => {
    const { data } = await axiosClient.post('/admin/aviso', datos);
    return data;
  },
  instrumento: async () => {
    const { data } = await axiosClient.get('/admin/instrumento');
    return data.rubros;
  },
  agregarPregunta: async (rubroId, texto) => {
    const { data } = await axiosClient.post(`/admin/rubros/${rubroId}/preguntas`, { texto });
    return data;
  },
  actualizarPregunta: async (id, datos) => {
    const { data } = await axiosClient.patch(`/admin/preguntas/${id}`, datos);
    return data;
  },
  actualizarRubro: async (id, datos) => {
    const { data } = await axiosClient.patch(`/admin/rubros/${id}`, datos);
    return data;
  }
};
