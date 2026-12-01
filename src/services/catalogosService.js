import axiosClient from '../api/axiosClient';

export const catalogosService = {
  obtener: async () => {
    const { data } = await axiosClient.get('/catalogos');
    return data;
  },
  aviso: async () => {
    const { data } = await axiosClient.get('/catalogos/aviso');
    return data.aviso;
  }
};
