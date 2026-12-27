import { z } from 'zod';
import { getTodayDateString, isValidDateString, isValidMonthString } from '../utils/dates.js';
import { INVALID_DATE_MESSAGE } from './readingValidation.js';

export const INVALID_MONTH_MESSAGE = 'Please provide a valid month in YYYY-MM format.';

export const reportQuerySchema = z.object({
  date: z
    .string()
    .refine(isValidDateString, { message: INVALID_DATE_MESSAGE })
    .optional()
    .transform((val) => val || getTodayDateString()),
});

export const trendsQuerySchema = z.object({
  month: z
    .string()
    .refine(isValidMonthString, { message: INVALID_MONTH_MESSAGE })
    .optional()
    .transform((val) => val || getTodayDateString().slice(0, 7)),
});
