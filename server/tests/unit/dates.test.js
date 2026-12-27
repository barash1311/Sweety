import { describe, expect, it } from 'vitest';
import {
  getDaysInMonth,
  getMonthRange,
  getPreviousMonthRange,
  getTodayDateString,
  isValidDateString,
} from '../../src/utils/dates.js';

describe('date utilities', () => {
  it('validates real calendar dates and rejects invalid ones', () => {
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2025-02-29')).toBe(false);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-13-10')).toBe(false);
    expect(isValidDateString('2026-1-5')).toBe(false);
    expect(isValidDateString('invalid')).toBe(false);
  });

  it('handles January to December year rollover', () => {
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
  });

  it('handles leap-year and non-leap-year February', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2025, 2)).toBe(28);
    expect(getPreviousMonthRange('2024-03-10')).toEqual({
      from: '2024-02-01',
      to: '2024-02-29',
    });
    expect(getPreviousMonthRange('2025-03-10')).toEqual({
      from: '2025-02-01',
      to: '2025-02-28',
    });
    expect(getMonthRange('2024-02')).toEqual({
      from: '2024-02-01',
      to: '2024-02-29',
      daysInMonth: 29,
    });
  });

  it('computes today respecting the explicit application timezone', () => {
    // 2026-10-15T20:00:00Z is 2026-10-16 01:30 in Asia/Kolkata (+05:30)
    const instant = new Date('2026-10-15T20:00:00.000Z');
    expect(getTodayDateString('UTC', instant)).toBe('2026-10-15');
    expect(getTodayDateString('Asia/Kolkata', instant)).toBe('2026-10-16');
  });
});
