import { useQuery } from '@tanstack/react-query';
import { doctorApi } from '../api/doctorApi.js';
import { queryKeys } from '../api/queryClient.js';

export function useAssignedPatients() {
  return useQuery({
    queryKey: queryKeys.doctorPatients,
    queryFn: doctorApi.listPatients,
  });
}

export function useDoctorPatientReports(patientId, date) {
  return useQuery({
    queryKey: queryKeys.doctorPatientReports(patientId, date),
    queryFn: () => doctorApi.getPatientReports(patientId, date),
    enabled: Boolean(patientId && date),
  });
}

export function useDoctorPatientTrends(patientId, month) {
  return useQuery({
    queryKey: queryKeys.doctorPatientTrends(patientId, month),
    queryFn: () => doctorApi.getPatientTrends(patientId, month),
    enabled: Boolean(patientId && month),
  });
}
