/** Llamadas a la API de periodos e instrumento. */
import axiosClient from '../api/axiosClient';

export const periodosService = {
  /** Lista los periodos. */
  listar: async () => {
    const { data } = await axiosClient.get('/admin/periodos');
    return data.periodos;
  },
  /** Crea un periodo. */
  crear: async (datos) => {
    const { data } = await axiosClient.post('/admin/periodos', datos);
    return data;
  },
  /** Abre un periodo. */
  abrir: async (id) => {
    const { data } = await axiosClient.post(`/admin/periodos/${id}/abrir`);
    return data;
  },
  /** Cierra un periodo. */
  cerrar: async (id) => {
    const { data } = await axiosClient.post(`/admin/periodos/${id}/cerrar`);
    return data;
  },
  /** Obtiene el aviso vigente. */
  aviso: async () => {
    const { data } = await axiosClient.get('/admin/aviso');
    return data.aviso;
  },
  /** Publica un nuevo aviso. */
  publicarAviso: async (datos) => {
    const { data } = await axiosClient.post('/admin/aviso', datos);
    return data;
  },
  /** Obtiene rubros y preguntas. */
  instrumento: async () => {
    const { data } = await axiosClient.get('/admin/instrumento');
    return data.rubros;
  },
  /** Obtiene la escala de madurez configurada. */
  escala: async () => {
    const { data } = await axiosClient.get('/admin/escala');
    return data.escala;
  },
  /** Actualiza la etiqueta y el significado de un nivel de la escala. */
  actualizarEscala: async (valor, datos) => {
    const { data } = await axiosClient.patch(`/admin/escala/${valor}`, datos);
    return data;
  },
  /** Agrega una pregunta a un rubro. */
  agregarPregunta: async (rubroId, texto) => {
    const { data } = await axiosClient.post(`/admin/rubros/${rubroId}/preguntas`, { texto });
    return data;
  },
  /** Actualiza una pregunta. */
  actualizarPregunta: async (id, datos) => {
    const { data } = await axiosClient.patch(`/admin/preguntas/${id}`, datos);
    return data;
  },
  /** Actualiza un rubro. */
  actualizarRubro: async (id, datos) => {
    const { data } = await axiosClient.patch(`/admin/rubros/${id}`, datos);
    return data;
  }
};
