import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getTodayDateString } from '../../src/utils/dates.js';
import { registerAndGetCookie } from '../helpers/authHelper.js';
import { clearDatabase, closeTestDatabase } from '../helpers/testDb.js';

function addDays(dateStr, offset) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

describe('Readings API', () => {
  const app = createApp();
  const today = getTodayDateString();
  const yesterday = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const tomorrow = addDays(today, 1);

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('requires authentication on all reading endpoints', async () => {
    expect((await request(app).get('/api/readings')).status).toBe(401);
    expect((await request(app).post('/api/readings').send({})).status).toBe(401);
    expect(
      (await request(app).get('/api/readings/00000000-0000-0000-0000-000000000001')).status
    ).toBe(401);
  });

  it('creates valid readings at exact boundaries 40 and 600', async () => {
    const { cookies } = await registerAndGetCookie(app);

    const low = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'MORNING_FASTING', value: 40 });
    expect(low.status).toBe(201);
    expect(low.body.data.reading.value).toBe(40);
    expect(low.body.data.reading.slotLabel).toBe('Morning (fasting)');

    const high = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_BREAKFAST', value: 600 });
    expect(high.status).toBe(201);
    expect(high.body.data.reading.value).toBe(600);
  });

  it('validates missing, out-of-range, decimal, and wrong-type glucose values', async () => {
    const { cookies } = await registerAndGetCookie(app);

    const missingRes = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'MORNING_FASTING' });
    expect(missingRes.status).toBe(400);
    expect(missingRes.body.error.message).toBe('Please enter a glucose value.');

    const invalidValues = [39, 601, 120.5, '120', true, false, [], {}];
    for (const val of invalidValues) {
      const res = await request(app)
        .post('/api/readings')
        .set('Cookie', cookies)
        .send({ readingDate: today, slot: 'MORNING_FASTING', value: val });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe(
        'Value must be a whole number between 40 and 600 mg/dl.'
      );
    }

    const nullRes = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'MORNING_FASTING', value: null });
    expect(nullRes.status).toBe(400);
    expect(nullRes.body.error.message).toBe('Please enter a glucose value.');
  });

  it('rejects invalid slots, malformed calendar dates, and future dates', async () => {
    const { cookies } = await registerAndGetCookie(app);

    const badSlot = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'MIDNIGHT_SNACK', value: 110 });
    expect(badSlot.status).toBe(400);

    for (const badDate of ['2026-02-30', '2026-13-10', 'not-a-date']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Cookie', cookies)
        .send({ readingDate: badDate, slot: 'AFTER_LUNCH', value: 120 });
      expect(res.status).toBe(400);
    }

    const futureRes = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: tomorrow, slot: 'MORNING_FASTING', value: 95 });
    expect(futureRes.status).toBe(400);
    expect(futureRes.body.error.message).toBe('Date cannot be in the future.');
  });

  it('enforces one reading per slot per day and max 4 readings per day', async () => {
    const { cookies } = await registerAndGetCookie(app);

    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_LUNCH', value: 145 });

    const duplicate = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_LUNCH', value: 150 });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_READING');
    expect(duplicate.body.error.message).toBe(
      'You already have an After lunch reading for this date.'
    );

    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'MORNING_FASTING', value: 96 });
    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_BREAKFAST', value: 140 });
    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_DINNER', value: 132 });

    // Daily limit message must take priority when all 4 slots are occupied
    const fifth = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_LUNCH', value: 160 });
    expect(fifth.status).toBe(409);
    expect(fifth.body.error.code).toBe('DAILY_LIMIT_REACHED');
    expect(fifth.body.error.message).toBe('You can add only 4 readings per day.');
  });

  it('handles concurrent duplicate creation requests safely', async () => {
    const { cookies } = await registerAndGetCookie(app);

    const payload = { readingDate: today, slot: 'MORNING_FASTING', value: 99 };
    const results = await Promise.all([
      request(app).post('/api/readings').set('Cookie', cookies).send(payload),
      request(app).post('/api/readings').set('Cookie', cookies).send(payload),
      request(app).post('/api/readings').set('Cookie', cookies).send(payload),
    ]);

    const createdCount = results.filter((r) => r.status === 201).length;
    const conflictCount = results.filter((r) => r.status === 409).length;

    expect(createdCount).toBe(1);
    expect(conflictCount).toBe(2);
  });

  it('supports updating value, slot, and date while rejecting conflicts and invalid patches', async () => {
    const { cookies } = await registerAndGetCookie(app);

    const r1 = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'MORNING_FASTING', value: 95 });
    const r2 = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_LUNCH', value: 145 });

    const id1 = r1.body.data.reading.id;

    // Update value without changing slot
    const updateVal = await request(app)
      .patch(`/api/readings/${id1}`)
      .set('Cookie', cookies)
      .send({ slot: 'MORNING_FASTING', value: 102 });
    expect(updateVal.status).toBe(200);
    expect(updateVal.body.data.reading.value).toBe(102);

    // Reject conflicting slot change on same date
    const conflictPatch = await request(app)
      .patch(`/api/readings/${id1}`)
      .set('Cookie', cookies)
      .send({ slot: 'AFTER_LUNCH' });
    expect(conflictPatch.status).toBe(409);

    // Change slot to available slot
    const changeSlot = await request(app)
      .patch(`/api/readings/${id1}`)
      .set('Cookie', cookies)
      .send({ slot: 'AFTER_BREAKFAST' });
    expect(changeSlot.status).toBe(200);
    expect(changeSlot.body.data.reading.slot).toBe('AFTER_BREAKFAST');

    // Change date
    const changeDate = await request(app)
      .patch(`/api/readings/${id1}`)
      .set('Cookie', cookies)
      .send({ readingDate: yesterday });
    expect(changeDate.status).toBe(200);
    expect(changeDate.body.data.reading.readingDate).toBe(yesterday);

    // Reject empty PATCH and unknown fields
    expect(
      (await request(app).patch(`/api/readings/${id1}`).set('Cookie', cookies).send({})).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .patch(`/api/readings/${id1}`)
          .set('Cookie', cookies)
          .send({ value: 110, userId: '00000000-0000-0000-0000-000000000002' })
      ).status
    ).toBe(400);

    // Delete reading and recreate the same slot
    const delRes = await request(app)
      .delete(`/api/readings/${r2.body.data.reading.id}`)
      .set('Cookie', cookies);
    expect(delRes.status).toBe(204);

    const recreate = await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_LUNCH', value: 138 });
    expect(recreate.status).toBe(201);
  });

  it('rejects malformed reading UUIDs', async () => {
    const { cookies } = await registerAndGetCookie(app);
    expect((await request(app).get('/api/readings/not-a-uuid').set('Cookie', cookies)).status).toBe(
      400
    );
    expect(
      (await request(app).delete('/api/readings/not-a-uuid').set('Cookie', cookies)).status
    ).toBe(400);
  });

  it('enforces strict cross-user data isolation and rejects body userId override', async () => {
    const userA = await registerAndGetCookie(app, { email: 'usera@example.com' });
    const userB = await registerAndGetCookie(app, { email: 'userb@example.com' });

    // Body userId must be rejected
    const overrideRes = await request(app)
      .post('/api/readings')
      .set('Cookie', userA.cookies)
      .send({
        readingDate: today,
        slot: 'MORNING_FASTING',
        value: 100,
        userId: userB.user.id,
      });
    expect(overrideRes.status).toBe(400);

    const created = await request(app)
      .post('/api/readings')
      .set('Cookie', userA.cookies)
      .send({ readingDate: today, slot: 'MORNING_FASTING', value: 100 });
    const readingId = created.body.data.reading.id;

    // User B cannot see, update, or delete User A's reading
    expect(
      (await request(app).get(`/api/readings/${readingId}`).set('Cookie', userB.cookies)).status
    ).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/readings/${readingId}`)
          .set('Cookie', userB.cookies)
          .send({ value: 200 })
      ).status
    ).toBe(404);
    expect(
      (await request(app).delete(`/api/readings/${readingId}`).set('Cookie', userB.cookies)).status
    ).toBe(404);

    const listB = await request(app).get('/api/readings').set('Cookie', userB.cookies);
    expect(listB.body.data).toEqual([]);
  });

  it('supports pagination, date range filters, and deterministic ordering', async () => {
    const { cookies } = await registerAndGetCookie(app);

    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: yesterday, slot: 'AFTER_DINNER', value: 130 });
    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'AFTER_LUNCH', value: 140 });
    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: today, slot: 'MORNING_FASTING', value: 92 });
    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: twoDaysAgo, slot: 'AFTER_BREAKFAST', value: 125 });

    const page1 = await request(app)
      .get('/api/readings?page=1&limit=2')
      .set('Cookie', cookies);
    expect(page1.status).toBe(200);
    expect(page1.body.pagination).toEqual({ page: 1, limit: 2, total: 4, totalPages: 2 });
    expect(page1.body.data[0].readingDate).toBe(today);
    expect(page1.body.data[0].slot).toBe('MORNING_FASTING');
    expect(page1.body.data[1].readingDate).toBe(today);
    expect(page1.body.data[1].slot).toBe('AFTER_LUNCH');

    const filtered = await request(app)
      .get(`/api/readings?from=${yesterday}&to=${today}`)
      .set('Cookie', cookies);
    expect(filtered.status).toBe(200);
    expect(filtered.body.pagination.total).toBe(3);

    expect(
      (await request(app).get('/api/readings?page=0').set('Cookie', cookies)).status
    ).toBe(400);
    expect(
      (await request(app).get('/api/readings?limit=101').set('Cookie', cookies)).status
    ).toBe(400);
    expect(
      (await request(app).get(`/api/readings?from=${today}&to=${yesterday}`).set('Cookie', cookies))
        .status
    ).toBe(400);
  });
});
