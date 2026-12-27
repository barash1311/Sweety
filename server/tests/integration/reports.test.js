import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { registerAndGetCookie } from '../helpers/authHelper.js';
import { clearDatabase, closeTestDatabase } from '../helpers/testDb.js';

describe('Reports API', () => {
  const app = createApp();

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('returns null statistics and zero count when no readings exist', async () => {
    const { cookies } = await registerAndGetCookie(app);

    const res = await request(app).get('/api/reports?date=2026-10-15').set('Cookie', cookies);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      selectedDate: '2026-10-15',
      daily: {
        from: '2026-10-15',
        to: '2026-10-15',
        highest: null,
        lowest: null,
        average: null,
        count: 0,
        readings: [],
      },
      monthToDate: {
        from: '2026-10-01',
        to: '2026-10-15',
        highest: null,
        lowest: null,
        average: null,
        count: 0,
      },
      previousMonth: {
        from: '2026-09-01',
        to: '2026-09-30',
        highest: null,
        lowest: null,
        average: null,
        count: 0,
      },
    });
  });

  it('calculates daily, MTD (excluding later dates), and previous month across individual readings', async () => {
    const { cookies } = await registerAndGetCookie(app);

    const seed = async (readingDate, slot, value) =>
      request(app)
        .post('/api/readings')
        .set('Cookie', cookies)
        .send({ readingDate, slot, value });

    // Previous month (September 2026)
    await seed('2026-09-01', 'MORNING_FASTING', 90);
    await seed('2026-09-30', 'AFTER_DINNER', 150);

    // Month-to-date day 1: 1 reading of 100
    await seed('2026-10-01', 'MORNING_FASTING', 100);

    // Selected date (2026-10-15): 4 readings inserted out of slot order
    await seed('2026-10-15', 'AFTER_DINNER', 165);
    await seed('2026-10-15', 'MORNING_FASTING', 95);
    await seed('2026-10-15', 'AFTER_LUNCH', 135);
    await seed('2026-10-15', 'AFTER_BREAKFAST', 120);

    // Later reading in October 2026 (must NOT be included in MTD ending 2026-10-15)
    await seed('2026-10-20', 'AFTER_LUNCH', 250);

    const res = await request(app).get('/api/reports?date=2026-10-15').set('Cookie', cookies);
    expect(res.status).toBe(200);

    const { daily, monthToDate, previousMonth } = res.body.data;

    // Daily: 95, 120, 135, 165 -> sum = 515 -> avg = 128.75 -> 128.8
    expect(daily.highest).toBe(165);
    expect(daily.lowest).toBe(95);
    expect(daily.average).toBe(128.8);
    expect(daily.count).toBe(4);
    expect(daily.readings.map((r) => r.slot)).toEqual([
      'MORNING_FASTING',
      'AFTER_BREAKFAST',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ]);

    // MTD across individual readings: 100, 95, 120, 135, 165 -> sum = 615 -> avg = 123
    // (Whereas unweighted average of daily averages would be (100 + 128.75) / 2 = 114.4)
    expect(monthToDate.from).toBe('2026-10-01');
    expect(monthToDate.to).toBe('2026-10-15');
    expect(monthToDate.highest).toBe(165);
    expect(monthToDate.lowest).toBe(95);
    expect(monthToDate.average).toBe(123);
    expect(monthToDate.count).toBe(5);

    // Previous month: 90, 150 -> avg = 120
    expect(previousMonth.from).toBe('2026-09-01');
    expect(previousMonth.to).toBe('2026-09-30');
    expect(previousMonth.highest).toBe(150);
    expect(previousMonth.lowest).toBe(90);
    expect(previousMonth.average).toBe(120);
    expect(previousMonth.count).toBe(2);
  });

  it('handles January to December rollover and leap-year February boundaries', async () => {
    const { cookies } = await registerAndGetCookie(app);

    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: '2025-12-31', slot: 'AFTER_DINNER', value: 140 });

    const janRes = await request(app).get('/api/reports?date=2026-01-10').set('Cookie', cookies);
    expect(janRes.status).toBe(200);
    expect(janRes.body.data.previousMonth).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
      highest: 140,
      lowest: 140,
      average: 140,
      count: 1,
    });

    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: '2024-02-29', slot: 'MORNING_FASTING', value: 88 });

    const leapRes = await request(app).get('/api/reports?date=2024-03-05').set('Cookie', cookies);
    expect(leapRes.status).toBe(200);
    expect(leapRes.body.data.previousMonth).toEqual({
      from: '2024-02-01',
      to: '2024-02-29',
      highest: 88,
      lowest: 88,
      average: 88,
      count: 1,
    });
  });

  it('isolates reports strictly per authenticated user', async () => {
    const userA = await registerAndGetCookie(app, { email: 'rep-a@example.com' });
    const userB = await registerAndGetCookie(app, { email: 'rep-b@example.com' });

    await request(app)
      .post('/api/readings')
      .set('Cookie', userA.cookies)
      .send({ readingDate: '2026-10-15', slot: 'MORNING_FASTING', value: 110 });

    const resB = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Cookie', userB.cookies);
    expect(resB.status).toBe(200);
    expect(resB.body.data.daily.count).toBe(0);
    expect(resB.body.data.daily.average).toBeNull();
  });

  it('rejects malformed date query parameters', async () => {
    const { cookies } = await registerAndGetCookie(app);
    const res = await request(app).get('/api/reports?date=2026-02-30').set('Cookie', cookies);
    expect(res.status).toBe(400);
  });

  it('returns monthly trends with null gaps and correct month boundaries', async () => {
    const { cookies } = await registerAndGetCookie(app);

    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: '2026-10-02', slot: 'MORNING_FASTING', value: 94 });
    await request(app)
      .post('/api/readings')
      .set('Cookie', cookies)
      .send({ readingDate: '2026-10-02', slot: 'AFTER_LUNCH', value: 142 });

    const res = await request(app).get('/api/reports/trends?month=2026-10').set('Cookie', cookies);
    expect(res.status).toBe(200);
    expect(res.body.data.month).toBe('2026-10');
    expect(res.body.data.from).toBe('2026-10-01');
    expect(res.body.data.to).toBe('2026-10-31');
    expect(res.body.data.totalReadings).toBe(2);
    expect(res.body.data.series).toHaveLength(31);
    expect(res.body.data.series[0]).toEqual({
      date: '2026-10-01',
      day: 1,
      MORNING_FASTING: null,
      AFTER_BREAKFAST: null,
      AFTER_LUNCH: null,
      AFTER_DINNER: null,
    });
    expect(res.body.data.series[1]).toEqual({
      date: '2026-10-02',
      day: 2,
      MORNING_FASTING: 94,
      AFTER_BREAKFAST: null,
      AFTER_LUNCH: 142,
      AFTER_DINNER: null,
    });

    const badMonth = await request(app)
      .get('/api/reports/trends?month=2026-13')
      .set('Cookie', cookies);
    expect(badMonth.status).toBe(400);
  });
});
