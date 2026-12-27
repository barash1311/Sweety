import { test, expect } from '@playwright/test';
import bcrypt from 'bcrypt';
import { getE2EPrisma, disconnectE2EPrisma } from '../helpers/database.js';
import { buildUniqueUser } from '../helpers/users.js';
import { getTodayDateString } from '../helpers/dates.js';

test.describe('Doctor assigned-patient dashboard', () => {
  const createdEmails = [];

  test.afterAll(async () => {
    const prisma = getE2EPrisma();
    for (const email of createdEmails) {
      await prisma.user.deleteMany({ where: { email: email.toLowerCase() } });
    }
    await disconnectE2EPrisma();
  });

  test('redirects doctor to /doctor, shows only assigned patients, read-only viewer, and isolates patient role', async ({
    page,
  }) => {
    const prisma = getE2EPrisma();
    const today = getTodayDateString();
    const doctorData = buildUniqueUser('dr');
    const pat1Data = buildUniqueUser('assigned-one');
    const pat2Data = buildUniqueUser('assigned-two');
    const pat3Data = buildUniqueUser('unassigned');
    createdEmails.push(doctorData.email, pat1Data.email, pat2Data.email, pat3Data.email);

    const passwordHash = await bcrypt.hash(doctorData.password, 10);
    const doctor = await prisma.user.create({
      data: { name: 'Dr. Priya Test', email: doctorData.email, passwordHash, role: 'DOCTOR' },
    });
    const pat1 = await prisma.user.create({
      data: { name: 'Alpha Patient', email: pat1Data.email, passwordHash, role: 'PATIENT' },
    });
    const pat2 = await prisma.user.create({
      data: { name: 'Beta Patient', email: pat2Data.email, passwordHash, role: 'PATIENT' },
    });
    await prisma.user.create({
      data: { name: 'Hidden Patient', email: pat3Data.email, passwordHash, role: 'PATIENT' },
    });

    await prisma.doctorPatientAssignment.createMany({
      data: [
        { doctorId: doctor.id, patientId: pat1.id },
        { doctorId: doctor.id, patientId: pat2.id },
      ],
    });

    await prisma.reading.createMany({
      data: [
        {
          userId: pat1.id,
          readingDate: new Date(`${today}T00:00:00.000Z`),
          slot: 'MORNING_FASTING',
          value: 94,
        },
        {
          userId: pat2.id,
          readingDate: new Date(`${today}T00:00:00.000Z`),
          slot: 'AFTER_LUNCH',
          value: 158,
        },
      ],
    });

    // Doctor login redirects to /doctor
    await page.goto('/login');
    await page.locator('#login-email').fill(doctorData.email);
    await page.locator('#login-password').fill(doctorData.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/doctor$/);
    await expect(page.getByText('Alpha Patient')).toBeVisible();
    await expect(page.getByText('Beta Patient')).toBeVisible();
    await expect(page.getByText('Hidden Patient')).toHaveCount(0);

    // Search filters assigned patients
    await page.getByLabel(/search assigned patients/i).fill('Alpha');
    await expect(page.getByText('Alpha Patient')).toBeVisible();
    await expect(page.getByText('Beta Patient')).toHaveCount(0);

    // Open Alpha Patient report (read-only)
    await page.getByRole('link', { name: /view reports/i }).click();
    await expect(page).toHaveURL(new RegExp(`/doctor/patients/${pat1.id}$`));
    await expect(page.getByText(/read-only view/i)).toBeVisible();
    await expect(page.getByText('94.0').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /add reading/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);

    // Back to list and open Beta Patient — verifies no stale Alpha data
    await page.getByRole('link', { name: /back to patient list/i }).click();
    await expect(page).toHaveURL(/\/doctor$/);
    await page.getByRole('link', { name: /view reports/i }).nth(1).click();
    await expect(page.getByText('158.0').first()).toBeVisible();
    await expect(page.getByText('94.0')).toHaveCount(0);

    // Logout clears session
    await page.getByRole('button', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    // Patient visiting /doctor is redirected to /dashboard
    await page.locator('#login-email').fill(pat1Data.email);
    await page.locator('#login-password').fill(doctorData.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/doctor');
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
