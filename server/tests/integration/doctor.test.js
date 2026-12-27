import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app.js';
import getPrisma from '../../src/config/prisma.js';
import { registerAndGetCookie } from '../helpers/authHelper.js';
import { clearDatabase, closeTestDatabase } from '../helpers/testDb.js';

async function createDoctorAndLogin(app, email = 'doc@example.com', name = 'Dr. Test') {
  const password = 'DoctorPassword123!';
  const passwordHash = await bcrypt.hash(password, 10);
  const doctor = await getPrisma().user.create({
    data: { name, email, passwordHash, role: 'DOCTOR' },
    select: { id: true, name: true, email: true, role: true },
  });
  const loginRes = await request(app).post('/api/auth/login').send({ email, password });
  return { doctor, cookies: loginRes.headers['set-cookie'] };
}

describe('Doctor role & assigned patient reports', () => {
  const app = createApp();

  beforeEach(async () => {
    const prisma = getPrisma();
    await prisma.doctorPatientAssignment.deleteMany();
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('prevents public registration from supplying a privileged role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@example.com',
      password: 'ExamplePassword123',
      role: 'DOCTOR',
    });
    expect(res.status).toBe(400);

    const normal = await registerAndGetCookie(app, { email: 'normal@example.com' });
    expect(normal.user.role).toBe('PATIENT');
  });

  it('blocks patients from doctor endpoints and doctors from reading mutations', async () => {
    const patient = await registerAndGetCookie(app, { email: 'pat@example.com' });
    const doctor = await createDoctorAndLogin(app);

    // Patient cannot access /api/doctor/*
    expect(
      (await request(app).get('/api/doctor/patients').set('Cookie', patient.cookies)).status
    ).toBe(403);

    // Doctor cannot access /api/readings (create/list/edit/delete)
    expect(
      (await request(app).get('/api/readings').set('Cookie', doctor.cookies)).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/readings')
          .set('Cookie', doctor.cookies)
          .send({ readingDate: '2026-10-15', slot: 'MORNING_FASTING', value: 100 })
      ).status
    ).toBe(403);
  });

  it('returns only assigned patients, enforces read-only reports/trends, and revokes access immediately', async () => {
    const prisma = getPrisma();
    const docA = await createDoctorAndLogin(app, 'doc-a@example.com', 'Dr. A');
    const docB = await createDoctorAndLogin(app, 'doc-b@example.com', 'Dr. B');

    const pat1 = await registerAndGetCookie(app, { name: 'Patient One', email: 'p1@example.com' });
    const pat2 = await registerAndGetCookie(app, { name: 'Patient Two', email: 'p2@example.com' });

    await request(app)
      .post('/api/readings')
      .set('Cookie', pat1.cookies)
      .send({ readingDate: '2026-10-15', slot: 'MORNING_FASTING', value: 98 });

    // Assign only pat1 to docA
    const assignment = await prisma.doctorPatientAssignment.create({
      data: { doctorId: docA.doctor.id, patientId: pat1.user.id },
    });

    // docA sees only pat1
    const listA = await request(app).get('/api/doctor/patients').set('Cookie', docA.cookies);
    expect(listA.status).toBe(200);
    expect(listA.body.data.patients).toHaveLength(1);
    expect(listA.body.data.patients[0].id).toBe(pat1.user.id);
    expect(listA.body.data.patients[0].passwordHash).toBeUndefined();

    // docB sees empty list
    const listB = await request(app).get('/api/doctor/patients').set('Cookie', docB.cookies);
    expect(listB.status).toBe(200);
    expect(listB.body.data.patients).toEqual([]);

    // docA can read pat1 reports and trends
    const repRes = await request(app)
      .get(`/api/doctor/patients/${pat1.user.id}/reports?date=2026-10-15`)
      .set('Cookie', docA.cookies);
    expect(repRes.status).toBe(200);
    expect(repRes.body.data.daily.average).toBe(98);

    const trendRes = await request(app)
      .get(`/api/doctor/patients/${pat1.user.id}/trends?month=2026-10`)
      .set('Cookie', docA.cookies);
    expect(trendRes.status).toBe(200);
    expect(trendRes.body.data.totalReadings).toBe(1);

    // Unassigned pat2 returns 404 for docA; pat1 returns 404 for docB
    expect(
      (
        await request(app)
          .get(`/api/doctor/patients/${pat2.user.id}/reports?date=2026-10-15`)
          .set('Cookie', docA.cookies)
      ).status
    ).toBe(404);
    expect(
      (
        await request(app)
          .get(`/api/doctor/patients/${pat1.user.id}/reports?date=2026-10-15`)
          .set('Cookie', docB.cookies)
      ).status
    ).toBe(404);

    // Malformed patient UUID returns 400
    expect(
      (
        await request(app)
          .get('/api/doctor/patients/not-a-uuid/reports')
          .set('Cookie', docA.cookies)
      ).status
    ).toBe(400);

    // Revoke assignment -> immediate 404 on next request
    await prisma.doctorPatientAssignment.delete({ where: { id: assignment.id } });
    expect(
      (
        await request(app)
          .get(`/api/doctor/patients/${pat1.user.id}/reports?date=2026-10-15`)
          .set('Cookie', docA.cookies)
      ).status
    ).toBe(404);
  });

  it('prevents self-assignment at the database constraint level', async () => {
    const prisma = getPrisma();
    const doc = await createDoctorAndLogin(app, 'selfdoc@example.com');

    await expect(
      prisma.doctorPatientAssignment.create({
        data: { doctorId: doc.doctor.id, patientId: doc.doctor.id },
      })
    ).rejects.toThrow();
  });
});
