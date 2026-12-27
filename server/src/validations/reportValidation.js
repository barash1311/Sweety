import { z } from 'zod';
import { getTodayDateString, isValidDateString } from '../utils/dates.js';
import { INVALID_DATE_MESSAGE } from './readingValidation.js';

export const reportQuerySchema = z.object({
  date: z
    .string()
    .refine(isValidDateString, { message: INVALID_DATE_MESSAGE })
    .optional()
    .transform((val) => val || getTodayDateString()),
});
