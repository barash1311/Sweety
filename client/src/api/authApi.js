import { apiRequest } from './client.js';

export const authApi = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload }).then((res) => res.data.user),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: payload }).then((res) => res.data.user),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: async () => {
    try {
      const res = await apiRequest('/auth/me');
      return res.data.user;
    } catch (err) {
      if (err?.status === 401) {
        return null;
      }
      throw err;
    }
  },
};
