import { getEnv } from '../config/env.js';

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_REGEX = /^(\d{4})-(\d{2})$/;

export function isValidDateString(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(DATE_REGEX);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isValidMonthString(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(MONTH_REGEX);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function getTodayDateString(timeZone = getEnv().APP_TIMEZONE, now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function isFutureDate(dateString, timeZone = getEnv().APP_TIMEZONE, now = new Date()) {
  return dateString > getTodayDateString(timeZone, now);
}

export function toDbDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatDbDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthStart(dateString) {
  const [year, month] = dateString.split('-');
  return `${year}-${month}-01`;
}

export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getMonthRange(monthString) {
  const [year, month] = monthString.split('-').map(Number);
  const lastDay = getDaysInMonth(year, month);
  const paddedMonth = String(month).padStart(2, '0');
  return {
    from: `${year}-${paddedMonth}-01`,
    to: `${year}-${paddedMonth}-${String(lastDay).padStart(2, '0')}`,
    daysInMonth: lastDay,
  };
}

export function getPreviousMonthRange(dateString) {
  const [year, month] = dateString.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const paddedMonth = String(prevMonth).padStart(2, '0');
  const lastDay = getDaysInMonth(prevYear, prevMonth);

  return {
    from: `${prevYear}-${paddedMonth}-01`,
    to: `${prevYear}-${paddedMonth}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function getAllDatesInMonth(monthString) {
  const [year, month] = monthString.split('-').map(Number);
  const days = getDaysInMonth(year, month);
  const paddedMonth = String(month).padStart(2, '0');
  const result = [];
  for (let day = 1; day <= days; day += 1) {
    result.push(`${year}-${paddedMonth}-${String(day).padStart(2, '0')}`);
  }
  return result;
}
