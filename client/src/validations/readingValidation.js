import { z } from 'zod';
import { getTodayDateString } from '../utils/dates.js';
import { READING_SLOTS } from '../utils/slots.js';

export const GLUCOSE_VALUE_REQUIRED_MESSAGE = 'Please enter a glucose value.';
export const GLUCOSE_VALUE_RANGE_MESSAGE =
  'Value must be a whole number between 40 and 600 mg/dl.';
export const FUTURE_DATE_MESSAGE = 'Date cannot be in the future.';

export const readingFormSchema = z.object({
  readingDate: z
    .string()
    .min(1, 'Please select a reading date.')
    .refine((val) => /^\d{4}-\d{2}-\d{2}$/.test(val), {
      message: 'Please provide a valid date in YYYY-MM-DD format.',
    })
    .refine((val) => val <= getTodayDateString(), {
      message: FUTURE_DATE_MESSAGE,
    }),
  slot: z.enum(READING_SLOTS, {
    errorMap: () => ({ message: 'Please select a valid reading slot.' }),
  }),
  value: z
    .string()
    .trim()
    .superRefine((raw, ctx) => {
      if (raw === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: GLUCOSE_VALUE_REQUIRED_MESSAGE,
        });
        return;
      }

      if (!/^-?\d+$/.test(raw)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: GLUCOSE_VALUE_RANGE_MESSAGE,
        });
        return;
      }

      const num = Number(raw);
      if (!Number.isInteger(num) || num < 40 || num > 600) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: GLUCOSE_VALUE_RANGE_MESSAGE,
        });
      }
    }),
});
