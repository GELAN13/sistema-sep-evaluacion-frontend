import axiosClient from '../api/axiosClient';

export const authService = {
  login: async (email, password) => {
    const { data } = await axiosClient.post('/auth/login', { email, password });
    return data;
  },
  perfil: async () => {
    const { data } = await axiosClient.get('/auth/perfil');
    return data.usuario;
  },
  cambiarPassword: async (password_actual, password_nueva) => {
    const { data } = await axiosClient.patch('/auth/password', {
      password_actual,
      password_nueva
    });
    return data;
  }
};
