import { z } from 'zod';
import { isFutureDate, isValidDateString } from '../utils/dates.js';
import { READING_SLOTS } from '../utils/slots.js';

export const GLUCOSE_VALUE_REQUIRED_MESSAGE = 'Please enter a glucose value.';
export const GLUCOSE_VALUE_RANGE_MESSAGE =
  'Value must be a whole number between 40 and 600 mg/dl.';
export const FUTURE_DATE_MESSAGE = 'Date cannot be in the future.';
export const INVALID_DATE_MESSAGE = 'Please provide a valid date in YYYY-MM-DD format.';
export const DAILY_LIMIT_MESSAGE = 'You can add only 4 readings per day.';

export const uuidSchema = z.string().uuid('Invalid reading ID format.');

export const readingDateSchema = z
  .string({ required_error: INVALID_DATE_MESSAGE, invalid_type_error: INVALID_DATE_MESSAGE })
  .refine(isValidDateString, { message: INVALID_DATE_MESSAGE })
  .refine((value) => !isFutureDate(value), { message: FUTURE_DATE_MESSAGE });

export const glucoseValueSchema = z.any().superRefine((val, ctx) => {
  if (val === undefined || val === null || val === '') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: GLUCOSE_VALUE_REQUIRED_MESSAGE,
    });
    return;
  }

  if (typeof val !== 'number' || !Number.isFinite(val) || !Number.isInteger(val)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: GLUCOSE_VALUE_RANGE_MESSAGE,
    });
    return;
  }

  if (val < 40 || val > 600) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: GLUCOSE_VALUE_RANGE_MESSAGE,
    });
  }
});

export const slotSchema = z.enum(READING_SLOTS, {
  errorMap: () => ({ message: 'Please select a valid reading slot.' }),
});

export const createReadingSchema = z
  .object({
    readingDate: readingDateSchema,
    slot: slotSchema,
    value: glucoseValueSchema,
  })
  .strict();

export const updateReadingSchema = z
  .object({
    readingDate: readingDateSchema.optional(),
    slot: slotSchema.optional(),
    value: glucoseValueSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Please provide at least one field to update.',
  });

export const listReadingsQuerySchema = z
  .object({
    from: z
      .string()
      .refine(isValidDateString, { message: INVALID_DATE_MESSAGE })
      .optional(),
    to: z
      .string()
      .refine(isValidDateString, { message: INVALID_DATE_MESSAGE })
      .optional(),
    page: z.coerce
      .number({ invalid_type_error: 'Page must be a positive integer.' })
      .int('Page must be a positive integer.')
      .min(1, 'Page must be at least 1.')
      .default(1),
    limit: z.coerce
      .number({ invalid_type_error: 'Limit must be an integer between 1 and 100.' })
      .int('Limit must be an integer between 1 and 100.')
      .min(1, 'Limit must be at least 1.')
      .max(100, 'Limit cannot exceed 100.')
      .default(20),
  })
  .refine(
    (data) => {
      if (data.from && data.to) {
        return data.from <= data.to;
      }
      return true;
    },
    { message: 'The start date cannot be after the end date.' }
  );
