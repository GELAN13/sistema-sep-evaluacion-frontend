/** Llamadas a la API de autenticación. */
import axiosClient from '../api/axiosClient';

export const authService = {
  /** Inicia sesión y guarda el token. */
  login: async (email, password) => {
    const { data } = await axiosClient.post('/auth/login', { email, password });
    return data;
  },
  /** Obtiene el perfil del usuario autenticado. */
  perfil: async () => {
    const { data } = await axiosClient.get('/auth/perfil');
    return data.usuario;
  },
  /** Cambia la contraseña actual. */
  cambiarPassword: async (password_actual, password_nueva) => {
    const { data } = await axiosClient.patch('/auth/password', {
      password_actual,
      password_nueva
    });
    return data;
  }
};
