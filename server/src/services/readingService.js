import getPrisma from '../config/prisma.js';
import { conflict, notFound } from '../utils/errors.js';
import { formatDbDate, toDbDate } from '../utils/dates.js';
import { getDuplicateSlotMessage, getSlotLabel, SLOT_ORDER } from '../utils/slots.js';
import { DAILY_LIMIT_MESSAGE } from '../validations/readingValidation.js';

const READING_SELECT = {
  id: true,
  readingDate: true,
  slot: true,
  value: true,
  createdAt: true,
  updatedAt: true,
};

export function serializeReading(record) {
  return {
    id: record.id,
    readingDate: formatDbDate(record.readingDate),
    slot: record.slot,
    slotLabel: getSlotLabel(record.slot),
    value: record.value,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function createReading(userId, { readingDate, slot, value }) {
  const prisma = getPrisma();
  const dbDate = toDbDate(readingDate);

  const existingForDate = await prisma.reading.findMany({
    where: {
      userId,
      readingDate: dbDate,
    },
    select: { slot: true },
  });

  if (existingForDate.length >= 4) {
    throw conflict('DAILY_LIMIT_REACHED', DAILY_LIMIT_MESSAGE);
  }

  if (existingForDate.some((r) => r.slot === slot)) {
    throw conflict('DUPLICATE_READING', getDuplicateSlotMessage(slot));
  }

  try {
    const created = await prisma.reading.create({
      data: {
        userId,
        readingDate: dbDate,
        slot,
        value,
      },
      select: READING_SELECT,
    });
    return serializeReading(created);
  } catch (err) {
    if (err?.code === 'P2002') {
      const countAfterRace = await prisma.reading.count({
        where: { userId, readingDate: dbDate },
      });
      if (countAfterRace >= 4) {
        throw conflict('DAILY_LIMIT_REACHED', DAILY_LIMIT_MESSAGE);
      }
      throw conflict('DUPLICATE_READING', getDuplicateSlotMessage(slot));
    }
    throw err;
  }
}

export async function listReadings(userId, { from, to, page, limit }) {
  const prisma = getPrisma();
  const where = { userId };

  if (from || to) {
    where.readingDate = {};
    if (from) where.readingDate.gte = toDbDate(from);
    if (to) where.readingDate.lte = toDbDate(to);
  }

  const skip = (page - 1) * limit;

  const [total, records] = await Promise.all([
    prisma.reading.count({ where }),
    prisma.reading.findMany({
      where,
      select: READING_SELECT,
      orderBy: [{ readingDate: 'desc' }, { slot: 'asc' }],
      skip,
      take: limit,
    }),
  ]);

  // PostgreSQL enum declaration order matches SLOT_ORDER, and we sort defensively
  // within each date so logical slot order is always deterministic.
  records.sort((a, b) => {
    const dateDiff = b.readingDate.getTime() - a.readingDate.getTime();
    if (dateDiff !== 0) return dateDiff;
    return SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot];
  });

  return {
    data: records.map(serializeReading),
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

export async function getReadingById(userId, id) {
  const prisma = getPrisma();
  const record = await prisma.reading.findFirst({
    where: { id, userId },
    select: READING_SELECT,
  });

  if (!record) {
    throw notFound('READING_NOT_FOUND', 'Reading not found.');
  }

  return serializeReading(record);
}

export async function updateReading(userId, id, updates) {
  const prisma = getPrisma();

  const existing = await prisma.reading.findFirst({
    where: { id, userId },
    select: READING_SELECT,
  });

  if (!existing) {
    throw notFound('READING_NOT_FOUND', 'Reading not found.');
  }

  const targetDateStr = updates.readingDate ?? formatDbDate(existing.readingDate);
  const targetDbDate = toDbDate(targetDateStr);
  const targetSlot = updates.slot ?? existing.slot;
  const targetValue = updates.value ?? existing.value;

  const dateChanged = targetDateStr !== formatDbDate(existing.readingDate);
  const slotChanged = targetSlot !== existing.slot;

  if (dateChanged || slotChanged) {
    const othersForTargetDate = await prisma.reading.findMany({
      where: {
        userId,
        readingDate: targetDbDate,
        id: { not: id },
      },
      select: { slot: true },
    });

    if (dateChanged && othersForTargetDate.length >= 4) {
      throw conflict('DAILY_LIMIT_REACHED', DAILY_LIMIT_MESSAGE);
    }

    if (othersForTargetDate.some((r) => r.slot === targetSlot)) {
      throw conflict('DUPLICATE_READING', getDuplicateSlotMessage(targetSlot));
    }
  }

  try {
    const updated = await prisma.reading.update({
      where: { id },
      data: {
        readingDate: targetDbDate,
        slot: targetSlot,
        value: targetValue,
      },
      select: READING_SELECT,
    });
    return serializeReading(updated);
  } catch (err) {
    if (err?.code === 'P2002') {
      const otherCount = await prisma.reading.count({
        where: { userId, readingDate: targetDbDate, id: { not: id } },
      });
      if (dateChanged && otherCount >= 4) {
        throw conflict('DAILY_LIMIT_REACHED', DAILY_LIMIT_MESSAGE);
      }
      throw conflict('DUPLICATE_READING', getDuplicateSlotMessage(targetSlot));
    }
    throw err;
  }
}

export async function deleteReading(userId, id) {
  const prisma = getPrisma();

  const existing = await prisma.reading.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw notFound('READING_NOT_FOUND', 'Reading not found.');
  }

  await prisma.reading.delete({
    where: { id },
  });
}
