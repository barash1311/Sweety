import { apiRequest } from './client.js';

export const authApi = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload }).then((res) => res.data.user),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: payload }).then((res) => res.data.user),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me').then((res) => res.data.user),
};
