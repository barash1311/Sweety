import { apiRequest } from './client.js';

export const readingsApi = {
  list: ({ from, to, page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return apiRequest(`/readings?${params.toString()}`);
  },
  getById: (id) => apiRequest(`/readings/${id}`).then((res) => res.data.reading),
  create: (payload) =>
    apiRequest('/readings', { method: 'POST', body: payload }).then((res) => res.data.reading),
  update: (id, payload) =>
    apiRequest(`/readings/${id}`, { method: 'PATCH', body: payload }).then(
      (res) => res.data.reading
    ),
  remove: (id) => apiRequest(`/readings/${id}`, { method: 'DELETE' }),
};
