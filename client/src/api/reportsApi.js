import { apiRequest } from './client.js';

export const reportsApi = {
  getSummary: (date) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    return apiRequest(`/reports?${params.toString()}`).then((res) => res.data);
  },
  getTrends: (month) => {
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    return apiRequest(`/reports/trends?${params.toString()}`).then((res) => res.data);
  },
};
