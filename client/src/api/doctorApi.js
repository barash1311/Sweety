import { apiRequest } from './client.js';

export const doctorApi = {
  listPatients: () => apiRequest('/doctor/patients').then((res) => res.data.patients),
  getPatientReports: (patientId, date) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    return apiRequest(`/doctor/patients/${patientId}/reports?${params.toString()}`).then(
      (res) => res.data
    );
  },
  getPatientTrends: (patientId, month) => {
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    return apiRequest(`/doctor/patients/${patientId}/trends?${params.toString()}`).then(
      (res) => res.data
    );
  },
};
