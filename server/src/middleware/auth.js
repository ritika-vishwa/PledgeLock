import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set. Add it to server/.env.');
  return secret;
}

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, jwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
}

export function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    lenderId: user.lenderId,
    lenderName: user.lenderName,
  };
}

// Verifies the Bearer token and re-fetches the user, so a deleted user's token
// stops working. Not applied to the pledge routes yet.
export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Sign in to continue.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret());
  } catch {
    return res
      .status(401)
      .json({ code: 'UNAUTHORIZED', message: 'Your session has expired. Sign in again.' });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'This account no longer exists.' });
  }

  req.user = user;
  next();
});

export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role)
      ? next()
      : res.status(403).json({ code: 'FORBIDDEN', message: 'Your role cannot do this.' });