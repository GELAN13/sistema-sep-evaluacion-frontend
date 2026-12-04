/** Llamadas a la API del panel administrativo. */
import axiosClient from '../api/axiosClient';

export const adminService = {
  /** Consulta los usuarios con filtros. */
  listarUsuarios: async (filtros = {}) => {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(([, valor]) => valor !== '' && valor !== null && valor !== undefined)
    );
    const { data } = await axiosClient.get('/admin/usuarios', { params });
    return data;
  },

  /** Crea un usuario interno. */
  crearUsuario: async (datos) => {
    const { data } = await axiosClient.post('/admin/usuarios', datos);
    return data;
  },

  /** Activa o desactiva un usuario. */
  cambiarEstado: async (id, activo) => {
    const { data } = await axiosClient.patch(`/admin/usuarios/${id}/estado`, { activo });
    return data;
  },

  /** Restablece la contraseña de un usuario. */
  restablecerPassword: async (id) => {
    const { data } = await axiosClient.post(`/admin/usuarios/${id}/restablecer`);
    return data;
  },

  /** Consulta los eventos de auditoría. */
  bitacora: async () => {
    const { data } = await axiosClient.get('/admin/bitacora');
    return data.eventos;
  }
};
