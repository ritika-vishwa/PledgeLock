import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { publicUser, requireAuth, signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';

const router = Router();

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res
        .status(400)
        .json({ code: 'VALIDATION_FAILED', message: 'Email and password are required.' });
    }
    if (!EMAIL_RE.test(email.trim())) {
      return res
        .status(400)
        .json({ code: 'VALIDATION_FAILED', message: 'Enter a valid email address.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

    // Same message whether the email or the password is wrong.
    if (!user || !ok) {
      return res
        .status(401)
        .json({ code: 'UNAUTHORIZED', message: 'Email or password is incorrect.' });
    }

    res.status(200).json({ token: signToken(user), user: publicUser(user) });
  }),
);

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
});

export default router;