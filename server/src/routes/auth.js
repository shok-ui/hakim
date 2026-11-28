import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/user.js';
import { env } from '../config/env.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/profile.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('A valid email is required').max(200),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72)
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(1, 'Password is required').max(72)
});

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });
}

router.post(
  '/register',
  rateLimit({ windowSeconds: 300, max: 10, prefix: 'rl:register' }),
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists', undefined, 'EMAIL_TAKEN');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash, role: 'patient' });

    res.status(201).json({ token: signToken(user), user: user.toPublicJSON() });
  })
);

router.post(
  '/login',
  rateLimit({ windowSeconds: 300, max: 10, prefix: 'rl:login' }),
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new ApiError(401, 'Invalid email or password', undefined, 'INVALID_CREDENTIALS');
    }

    res.json({ token: signToken(user), user: user.toPublicJSON() });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) {
      throw new ApiError(401, 'This account no longer exists', undefined, 'ACCOUNT_GONE');
    }
    res.json({ user: user.toPublicJSON() });
  })
);

// PATCH /api/auth/me - update own profile details (name and phone).
// Email and role are intentionally immutable here: changing an email needs
// ownership verification and roles are managed by admins only.
router.patch(
  '/me',
  requireAuth,
  rateLimit({ windowSeconds: 300, max: 20, prefix: 'rl:profile' }),
  validate({ body: updateProfileSchema }),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) {
      throw new ApiError(401, 'This account no longer exists', undefined, 'ACCOUNT_GONE');
    }

    user.name = req.body.name;
    user.phone = req.body.phone;
    await user.save();

    res.json({ user: user.toPublicJSON() });
  })
);

// POST /api/auth/change-password - verify the current password, then rotate
// the hash. Rate limited harder than profile edits; sessions keep working
// because tokens are stateless (documented in the README).
router.post(
  '/change-password',
  requireAuth,
  rateLimit({ windowSeconds: 300, max: 5, prefix: 'rl:password' }),
  validate({ body: changePasswordSchema }),
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user) {
      throw new ApiError(401, 'This account no longer exists', undefined, 'ACCOUNT_GONE');
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError(403, 'Current password is incorrect', undefined, 'WRONG_PASSWORD');
    }

    const sameAsCurrent = await bcrypt.compare(newPassword, user.passwordHash);
    if (sameAsCurrent) {
      throw new ApiError(
        422,
        'New password must be different from the current one',
        undefined,
        'PASSWORD_UNCHANGED'
      );
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ ok: true });
  })
);

export default router;
