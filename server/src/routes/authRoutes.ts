import { Router } from 'express';
import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import {
  clearAuthCookies,
  issueAuthCookies,
  requireAuth,
  sendError,
  type AuthenticatedRequest,
  type AuthUser,
  type UserRole,
} from '../middleware/auth.js';

const router = Router();
const VALID_ROLES: UserRole[] = ['lender', 'warehouse', 'auditor'];

router.post('/auth/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const orgName = String(req.body?.orgName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const role = String(req.body?.role ?? 'lender').trim() as UserRole;

    if (!name || !orgName || !email || !password) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Name, organization, email, and password are required.',
      );
      return;
    }
    if (!email.includes('@')) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Provide a valid email address.');
      return;
    }
    if (password.length < 6) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Password must be at least 6 characters long.',
      );
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Role must be one of: lender, warehouse, auditor.',
      );
      return;
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      sendError(
        res,
        409,
        'EMAIL_EXISTS',
        'An account with this email already exists. Sign in instead.',
      );
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create({
      email,
      passwordHash,
      name,
      orgName,
      role,
    });

    const authUser: AuthUser = {
      id: String(created._id),
      email: created.email,
      name: created.name,
      orgName: created.orgName,
      role: created.role as UserRole,
    };

    const accessToken = issueAuthCookies(res, authUser, req);
    res.status(201).json({ user: authUser, accessToken });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Email and password are required.');
      return;
    }

    const user = await User.findOne({ email }).lean();
    if (!user) {
      sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
      return;
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
      return;
    }

    const authUser: AuthUser = {
      id: String(user._id),
      email: user.email,
      name: user.name,
      orgName: user.orgName,
      role: user.role as UserRole,
    };

    const accessToken = issueAuthCookies(res, authUser, req);
    res.json({ user: authUser, accessToken });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (req, res) => {
  clearAuthCookies(res, req);
  res.json({ ok: true });
});

router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

router.get('/auth/demo-users', async (_req, res, next) => {
  try {
    const users = await User.find({}, { email: 1, name: 1, orgName: 1, role: 1 })
      .sort({ role: 1, email: 1 })
      .lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

export default router;
