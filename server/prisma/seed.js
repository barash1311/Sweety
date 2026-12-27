import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import {
  getDaysInMonth,
  getPreviousMonthRange,
  getTodayDateString,
  toDbDate,
} from '../src/utils/dates.js';

const DEMO_NAME = 'Demo User';
const DEMO_EMAIL = 'demo@sweety.example';
const DEMO_PASSWORD = 'SweetyDemo123!';

const SLOTS = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];

// Deterministic pseudo-random helper so repeated runs produce identical values
function deterministicValue(seed, min, max) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const frac = x - Math.floor(x);
  return Math.round(min + frac * (max - min));
}

function buildReadingValue(slot, daySeed) {
  switch (slot) {
    case 'MORNING_FASTING':
      return deterministicValue(daySeed + 1, 86, 114);
    case 'AFTER_BREAKFAST':
      return deterministicValue(daySeed + 2, 122, 168);
    case 'AFTER_LUNCH':
      return deterministicValue(daySeed + 3, 118, 162);
    case 'AFTER_DINNER':
      return deterministicValue(daySeed + 4, 112, 154);
    default:
      return 110;
  }
}

function generateSampleReadings(userId, todayStr) {
  const readings = [];
  const [todayYear, todayMonth, todayDay] = todayStr.split('-').map(Number);

  // Previous calendar month
  const prevRange = getPreviousMonthRange(todayStr);
  const [prevYear, prevMonth] = prevRange.from.split('-').map(Number);
  const prevDays = getDaysInMonth(prevYear, prevMonth);

  for (let day = 1; day <= prevDays; day += 1) {
    // Leave some days without readings
    if (day % 6 === 0) continue;

    const dateStr = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dbDate = toDbDate(dateStr);
    const seedBase = prevYear * 10000 + prevMonth * 100 + day;

    // Mix of full (4) and partial (2 or 3) days
    const slotCount = day % 3 === 0 ? 3 : day % 5 === 0 ? 2 : 4;
    for (let s = 0; s < slotCount; s += 1) {
      readings.push({
        userId,
        readingDate: dbDate,
        slot: SLOTS[s],
        value: buildReadingValue(SLOTS[s], seedBase + s * 17),
      });
    }
  }

  // Current month up to yesterday
  for (let day = 1; day < todayDay; day += 1) {
    // Leave a couple of empty days
    if (day % 7 === 0) continue;

    const dateStr = `${todayYear}-${String(todayMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dbDate = toDbDate(dateStr);
    const seedBase = todayYear * 10000 + todayMonth * 100 + day;

    const slotCount = day % 4 === 0 ? 2 : day % 2 === 0 ? 4 : 3;
    for (let s = 0; s < slotCount; s += 1) {
      readings.push({
        userId,
        readingDate: dbDate,
        slot: SLOTS[s],
        value: buildReadingValue(SLOTS[s], seedBase + s * 17),
      });
    }
  }

  // Today: record 3 of 4 slots so the dashboard immediately demonstrates both
  // recorded slots and an available "Add reading" slot.
  const todayDbDate = toDbDate(todayStr);
  const todaySlots = [
    { slot: 'MORNING_FASTING', value: 96 },
    { slot: 'AFTER_BREAKFAST', value: 142 },
    { slot: 'AFTER_LUNCH', value: 135 },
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
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const user = await prisma.user.upsert({
      where: { email: DEMO_EMAIL },
      update: {},
      create: {
        name: DEMO_NAME,
        email: DEMO_EMAIL,
        passwordHash,
      },
      select: { id: true, email: true },
    });

    const sampleReadings = generateSampleReadings(user.id, todayStr);
    const result = await prisma.reading.createMany({
      data: sampleReadings,
      skipDuplicates: true,
    });

    const totalForDemo = await prisma.reading.count({
      where: { userId: user.id },
    });

    console.log(
      `Seeded demo account (${user.email}): inserted ${result.count} new reading(s), ${totalForDemo} total.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
