import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export type UserRole = 'lender' | 'warehouse' | 'auditor';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  orgName: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export const ACCESS_COOKIE = 'pl_access';
export const REFRESH_COOKIE = 'pl_refresh';

const ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || 'pledgelock-dev-access-secret-hackodisha-2026';
const REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || 'pledgelock-dev-refresh-secret-hackodisha-2026';

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  detail?: Record<string, unknown>,
) {
  return res.status(status).json(detail ? { code, message, detail } : { code, message });
}

export function parseCookies(header?: string): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function isHttpsRequest(req?: Request): boolean {
  if (!req) return process.env.NODE_ENV === 'production';
  const proto = String(req.headers['x-forwarded-proto'] ?? '').toLowerCase();
  return req.secure || proto.includes('https');
}

export function issueAuthCookies(res: Response, user: AuthUser, req?: Request): string {
  const accessToken = jwt.sign(user, ACCESS_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' });

  const https = isHttpsRequest(req);
  const common = {
    httpOnly: true,
    sameSite: (https ? 'none' : 'lax') as 'none' | 'lax',
    secure: https,
    path: '/',
  };

  res.cookie(ACCESS_COOKIE, accessToken, { ...common, maxAge: 15 * 60 * 1000 });
  res.cookie(REFRESH_COOKIE, refreshToken, { ...common, maxAge: 7 * 24 * 60 * 60 * 1000 });
  return accessToken;
}

export function clearAuthCookies(res: Response, req?: Request): void {
  const https = isHttpsRequest(req);
  const common = {
    httpOnly: true,
    sameSite: (https ? 'none' : 'lax') as 'none' | 'lax',
    secure: https,
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE, common);
  res.clearCookie(REFRESH_COOKIE, common);
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const cookies = parseCookies(req.headers.cookie);
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : undefined;

  const accessToken = cookies[ACCESS_COOKIE] || bearerToken;

  if (accessToken) {
    try {
      const payload = jwt.verify(accessToken, ACCESS_SECRET) as AuthUser;
      req.user = {
        id: payload.id,
        email: payload.email,
        name: payload.name,
        orgName: payload.orgName,
        role: payload.role,
      };
      next();
      return;
    } catch {
      // Fall through to refresh cookie check
    }
  }

  const refreshToken = cookies[REFRESH_COOKIE];
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, REFRESH_SECRET) as { id: string };
      const dbUser = await User.findById(decoded.id).lean();
      if (dbUser) {
        const authUser: AuthUser = {
          id: String(dbUser._id),
          email: dbUser.email,
          name: dbUser.name,
          orgName: dbUser.orgName,
          role: dbUser.role as UserRole,
        };
        issueAuthCookies(res, authUser, req);
        req.user = authUser;
        next();
        return;
      }
    } catch {
      // Invalid refresh token
    }
  }

  sendError(res, 401, 'UNAUTHORIZED', 'Authentication required. Please sign in.');
}

export function requireRole(...allowed: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 401, 'UNAUTHORIZED', 'Authentication required.');
      return;
    }
    if (!allowed.includes(req.user.role)) {
      sendError(
        res,
        403,
        'FORBIDDEN_ROLE',
        `Role '${req.user.role}' is not permitted to perform this action.`,
        { requiredRoles: allowed, currentRole: req.user.role },
      );
      return;
    }
    next();
  };
}
