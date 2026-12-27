import { z } from 'zod';

const MAX_BCRYPT_BYTES = 72;

export function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

const emailSchema = z
  .string({ required_error: 'Email address is required.' })
  .trim()
  .min(1, 'Email address is required.')
  .max(254, 'Email address is too long.')
  .email('Please enter a valid email address.')
  .transform((val) => val.toLowerCase());

const passwordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters long.')
  .refine((val) => Buffer.byteLength(val, 'utf8') <= MAX_BCRYPT_BYTES, {
    message: `Password must not exceed ${MAX_BCRYPT_BYTES} bytes.`,
  });

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: 'Full name is required.' })
      .trim()
      .min(2, 'Name must be at least 2 characters long.')
      .max(120, 'Name must be at most 120 characters long.'),
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string({ required_error: 'Password is required.' })
      .min(1, 'Password is required.')
      .refine((val) => Buffer.byteLength(val, 'utf8') <= MAX_BCRYPT_BYTES, {
        message: 'Invalid email or password.',
      }),
  })
  .strict();
