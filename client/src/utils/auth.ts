import type { RoleId } from '../types/pledge';

// Session lives in localStorage. The server stays the real authority:
// every request re-checks the token, this file only remembers it.
const TOKEN_KEY = 'pledgelock.token.v1';
const USER_KEY = 'pledgelock.user.v1';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  lenderId: string;
  lenderName: string;
}

export interface Session {
  token: string;
  user: SessionUser;
}

// Where each role lands after signing in.
export const ROLE_HOME: Record<RoleId, string> = {
  LENDER_A: '/terminal',
  LENDER_B: '/terminal',
  AUDITOR: '/ledger',
};

const NEXT_ALLOWED = ['/terminal', '/ledger', '/registry'];

export function safeNextPath(raw: string | null | undefined): string | null {
  return raw && NEXT_ALLOWED.includes(raw) ? raw : null;
}

function tokenExpired(token: string): boolean {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(base64)) as { exp?: number };
    return typeof exp === 'number' ? exp * 1000 < Date.now() : false;
  } catch {
    return true;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getSession(): Session | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const raw = localStorage.getItem(USER_KEY);
    if (!token || !raw || tokenExpired(token)) return null;
    return { token, user: JSON.parse(raw) as SessionUser };
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(TOKEN_KEY, session.token);
    localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  } catch {
    // Storage blocked: user signs in again on reload.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Nothing to clear.
  }
}