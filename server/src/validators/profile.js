import { z } from 'zod';

// Profile self-service schemas, shared by the PATCH /auth/me and
// POST /auth/change-password routes and by unit tests.

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    phone: z
      .string()
      .trim()
      .max(32, 'Phone must be 32 characters or fewer')
      .regex(/^[+\d\s().-]*$/, 'Phone can only contain digits and + ( ) - . characters')
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(72),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(72, 'New password must be 72 characters or fewer')
      .regex(/[a-zA-Z]/, 'New password must contain a letter')
      .regex(/[0-9]/, 'New password must contain a digit')
  })
  .strict();
