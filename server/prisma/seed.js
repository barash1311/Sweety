import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import {
  getDaysInMonth,
  getPreviousMonthRange,
  getTodayDateString,
  toDbDate,
} from '../src/utils/dates.js';

const DEMO_PASSWORD = 'SweetyDemo123!';
const DOCTOR_PASSWORD = 'SweetyDoctor123!';

const DEMO_PATIENTS = [
  { name: 'Demo User', email: 'demo@sweety.example', offset: 0, assignedToDoctor: true },
  { name: 'Aarav Patel', email: 'patient2@sweety.example', offset: 11, assignedToDoctor: true },
  { name: 'Meera Nair', email: 'patient3@sweety.example', offset: -7, assignedToDoctor: false },
];

const DEMO_DOCTOR = {
  name: 'Dr. Priya Verma',
  email: 'doctor@sweety.example',
};

const SLOTS = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];

// Deterministic pseudo-random helper so repeated runs produce identical values
function deterministicValue(seed, min, max) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const frac = x - Math.floor(x);
  return Math.round(min + frac * (max - min));
}

function buildReadingValue(slot, daySeed, offset = 0) {
  let raw;
  switch (slot) {
    case 'MORNING_FASTING':
      raw = deterministicValue(daySeed + 1, 86, 114) + offset;
      break;
    case 'AFTER_BREAKFAST':
      raw = deterministicValue(daySeed + 2, 122, 168) + offset;
      break;
    case 'AFTER_LUNCH':
      raw = deterministicValue(daySeed + 3, 118, 162) + offset;
      break;
    case 'AFTER_DINNER':
      raw = deterministicValue(daySeed + 4, 112, 154) + offset;
      break;
    default:
      raw = 110;
  }
  return Math.max(40, Math.min(600, raw));
}

function generateSampleReadings(userId, todayStr, offset = 0) {
  const readings = [];
  const [todayYear, todayMonth, todayDay] = todayStr.split('-').map(Number);

  // Previous calendar month
  const prevRange = getPreviousMonthRange(todayStr);
  const [prevYear, prevMonth] = prevRange.from.split('-').map(Number);
  const prevDays = getDaysInMonth(prevYear, prevMonth);

  for (let day = 1; day <= prevDays; day += 1) {
    if (day % 6 === 0) continue;

    const dateStr = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dbDate = toDbDate(dateStr);
    const seedBase = prevYear * 10000 + prevMonth * 100 + day + Math.abs(offset) * 31;

    const slotCount = day % 3 === 0 ? 3 : day % 5 === 0 ? 2 : 4;
    for (let s = 0; s < slotCount; s += 1) {
      readings.push({
        userId,
        readingDate: dbDate,
        slot: SLOTS[s],
        value: buildReadingValue(SLOTS[s], seedBase + s * 17, offset),
      });
    }
  }

  // Current month up to yesterday
  for (let day = 1; day < todayDay; day += 1) {
    if (day % 7 === 0) continue;

    const dateStr = `${todayYear}-${String(todayMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dbDate = toDbDate(dateStr);
    const seedBase = todayYear * 10000 + todayMonth * 100 + day + Math.abs(offset) * 31;

    const slotCount = day % 4 === 0 ? 2 : day % 2 === 0 ? 4 : 3;
    for (let s = 0; s < slotCount; s += 1) {
      readings.push({
        userId,
        readingDate: dbDate,
        slot: SLOTS[s],
        value: buildReadingValue(SLOTS[s], seedBase + s * 17, offset),
      });
    }
  }

  // Today: 3 of 4 slots recorded so demos always have an available slot to add
  const todayDbDate = toDbDate(todayStr);
  const todaySlots = [
    { slot: 'MORNING_FASTING', value: Math.max(40, Math.min(600, 96 + offset)) },
    { slot: 'AFTER_BREAKFAST', value: Math.max(40, Math.min(600, 142 + offset)) },
    { slot: 'AFTER_LUNCH', value: Math.max(40, Math.min(600, 135 + offset)) },
  ];

  for (const item of todaySlots) {
    readings.push({
      userId,
      readingDate: todayDbDate,
      slot: item.slot,
      value: item.value,
    });
  }

  return readings;
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run demo seed script in production environment.');
  }

  const prisma = new PrismaClient();
  const timeZone = process.env.APP_TIMEZONE || 'Asia/Kolkata';
  const todayStr = getTodayDateString(timeZone);

  try {
    const [patientPasswordHash, doctorPasswordHash] = await Promise.all([
      bcrypt.hash(DEMO_PASSWORD, 10),
      bcrypt.hash(DOCTOR_PASSWORD, 10),
    ]);

    const doctor = await prisma.user.upsert({
      where: { email: DEMO_DOCTOR.email },
      update: {},
      create: {
        name: DEMO_DOCTOR.name,
        email: DEMO_DOCTOR.email,
        passwordHash: doctorPasswordHash,
        role: 'DOCTOR',
      },
      select: { id: true, email: true },
    });

    for (const spec of DEMO_PATIENTS) {
      const patient = await prisma.user.upsert({
        where: { email: spec.email },
        update: {},
        create: {
          name: spec.name,
          email: spec.email,
          passwordHash: patientPasswordHash,
          role: 'PATIENT',
        },
        select: { id: true, email: true },
      });

      const sampleReadings = generateSampleReadings(patient.id, todayStr, spec.offset);
      const inserted = await prisma.reading.createMany({
        data: sampleReadings,
        skipDuplicates: true,
      });

      const totalForPatient = await prisma.reading.count({
        where: { userId: patient.id },
      });

      if (spec.assignedToDoctor) {
        await prisma.doctorPatientAssignment.upsert({
          where: {
            doctor_patient_unique: {
              doctorId: doctor.id,
              patientId: patient.id,
            },
          },
          update: {},
          create: {
            doctorId: doctor.id,
            patientId: patient.id,
          },
        });
      }

      console.log(
        `Seeded patient ${patient.email}: inserted ${inserted.count} new reading(s), ${totalForPatient} total${
          spec.assignedToDoctor ? ` (assigned to ${doctor.email})` : ' (unassigned)'
        }.`
      );
    }

    const assignedCount = await prisma.doctorPatientAssignment.count({
      where: { doctorId: doctor.id },
    });
    console.log(`Doctor ${doctor.email} has ${assignedCount} assigned patient(s).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
