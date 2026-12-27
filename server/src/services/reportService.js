import getPrisma from '../config/prisma.js';
import {
  formatDbDate,
  getAllDatesInMonth,
  getMonthRange,
  getMonthStart,
  getPreviousMonthRange,
  toDbDate,
} from '../utils/dates.js';
import { SLOT_ORDER } from '../utils/slots.js';
import { serializeReading } from './readingService.js';

function roundOneDecimal(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return null;
  }
  return Math.round(Number(value) * 10) / 10;
}

async function aggregateRange(prisma, userId, from, to) {
  const result = await prisma.reading.aggregate({
    where: {
      userId,
      readingDate: {
        gte: toDbDate(from),
        lte: toDbDate(to),
      },
    },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
    _count: { value: true },
  });

  const count = result._count.value;
  if (count === 0) {
    return {
      from,
      to,
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    };
  }

  return {
    from,
    to,
    highest: result._max.value,
    lowest: result._min.value,
    average: roundOneDecimal(result._avg.value),
    count,
  };
}

export async function getReportsForDate(userId, selectedDate) {
  const prisma = getPrisma();
  const mtdFrom = getMonthStart(selectedDate);
  const prevMonth = getPreviousMonthRange(selectedDate);
  const selectedDbDate = toDbDate(selectedDate);

  const [dailySummary, dailyRecords, monthToDate, previousMonth] = await Promise.all([
    aggregateRange(prisma, userId, selectedDate, selectedDate),
    prisma.reading.findMany({
      where: {
        userId,
        readingDate: selectedDbDate,
      },
      select: {
        id: true,
        readingDate: true,
        slot: true,
        value: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    aggregateRange(prisma, userId, mtdFrom, selectedDate),
    aggregateRange(prisma, userId, prevMonth.from, prevMonth.to),
  ]);

  dailyRecords.sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]);

  return {
    selectedDate,
    daily: {
      ...dailySummary,
      readings: dailyRecords.map(serializeReading),
    },
    monthToDate,
    previousMonth,
  };
}

export async function getMonthlyTrends(userId, month) {
  const prisma = getPrisma();
  const { from, to } = getMonthRange(month);

  const records = await prisma.reading.findMany({
    where: {
      userId,
      readingDate: {
        gte: toDbDate(from),
        lte: toDbDate(to),
      },
    },
    select: {
      readingDate: true,
      slot: true,
      value: true,
    },
    orderBy: { readingDate: 'asc' },
  });

  const byDate = new Map();
  for (const record of records) {
    const key = formatDbDate(record.readingDate);
    if (!byDate.has(key)) {
      byDate.set(key, {});
    }
    byDate.get(key)[record.slot] = record.value;
  }

  const allDates = getAllDatesInMonth(month);
  const series = allDates.map((date) => {
    const values = byDate.get(date) || {};
    return {
      date,
      day: Number(date.slice(8, 10)),
      MORNING_FASTING: values.MORNING_FASTING ?? null,
      AFTER_BREAKFAST: values.AFTER_BREAKFAST ?? null,
      AFTER_LUNCH: values.AFTER_LUNCH ?? null,
      AFTER_DINNER: values.AFTER_DINNER ?? null,
    };
  });

  return {
    month,
    from,
    to,
    totalReadings: records.length,
    series,
  };
}
