import { QueryClient } from '@tanstack/react-query';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => {
          if (error?.status === 401 || error?.status === 403 || error?.status === 404) {
            return false;
          }
          return failureCount < 1;
        },
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export const queryKeys = {
  me: ['auth', 'me'],
  readings: ['readings'],
  readingsList: (params) => ['readings', 'list', params],
  reports: ['reports'],
  reportsSummary: (date) => ['reports', 'summary', date],
  trends: ['trends'],
  trendsMonth: (month) => ['trends', 'month', month],
  doctorPatients: ['doctor', 'patients'],
  doctorPatientReports: (patientId, date) => ['doctor', 'patient', patientId, 'reports', date],
  doctorPatientTrends: (patientId, month) => ['doctor', 'patient', patientId, 'trends', month],
};
