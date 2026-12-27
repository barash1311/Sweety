import getPrisma from '../config/prisma.js';
import { notFound } from '../utils/errors.js';
import { getMonthlyTrends, getReportsForDate } from './reportService.js';

export async function listAssignedPatients(doctorId) {
  const prisma = getPrisma();
  const assignments = await prisma.doctorPatientAssignment.findMany({
    where: {
      doctorId,
      patient: { role: 'PATIENT' },
    },
    select: {
      assignedAt: true,
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      patient: { name: 'asc' },
    },
  });

  return assignments.map((item) => ({
    id: item.patient.id,
    name: item.patient.name,
    email: item.patient.email,
    assignedAt: item.assignedAt,
  }));
}

export async function assertAssignedPatient(doctorId, patientId) {
  const prisma = getPrisma();
  const assignment = await prisma.doctorPatientAssignment.findFirst({
    where: {
      doctorId,
      patientId,
      patient: { role: 'PATIENT' },
    },
    select: {
      assignedAt: true,
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!assignment) {
    throw notFound('PATIENT_NOT_FOUND', 'Assigned patient not found.');
  }

  return {
    id: assignment.patient.id,
    name: assignment.patient.name,
    email: assignment.patient.email,
    assignedAt: assignment.assignedAt,
  };
}

export async function getAssignedPatientReports(doctorId, patientId, selectedDate) {
  const patient = await assertAssignedPatient(doctorId, patientId);
  const reports = await getReportsForDate(patient.id, selectedDate);
  return { patient, ...reports };
}

export async function getAssignedPatientTrends(doctorId, patientId, month) {
  const patient = await assertAssignedPatient(doctorId, patientId);
  const trends = await getMonthlyTrends(patient.id, month);
  return { patient, ...trends };
}
