import axios from 'axios';
import type {
  ActivePledge,
  AuditResponse,
  CustodyEvent,
  FieldDiff,
  Kpis,
  LienCertificate,
  PledgeOutcome,
  PledgeRequest,
  ReleaseResponse,
  WarehouseReceipt,
} from '../types/pledge';

import { clearSession, getToken, type Session } from '../utils/auth';

function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return '/api';
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: { 'Content-Type': 'application/json' },
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isWarehouseReceipt(value: unknown): value is WarehouseReceipt {
  if (!isRecord(value)) return false;
  return (
    typeof value.receiptNumber === 'string' &&
    typeof value.depositorName === 'string' &&
    typeof value.warehouseId === 'string' &&
    typeof value.commodity === 'string' &&
    typeof value.quantityMT === 'number' &&
    typeof value.valuationINR === 'number' &&
    typeof value.genesisHash === 'string' &&
    typeof value.currentHeadHash === 'string' &&
    ['AVAILABLE', 'PLEDGED', 'RELEASED'].includes(String(value.status))
  );
}

function isKpis(value: unknown): value is Kpis {
  if (!isRecord(value)) return false;
  return [
    'totalCollateralLockedINR',
    'activeLiens',
    'doublePledgesBlocked',
    'tamperAttemptsPrevented',
  ].every((key) => typeof value[key] === 'number' && Number.isFinite(value[key]));
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 401 &&
      !err.config?.url?.includes('/auth/login')
    ) {
      clearSession();
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(err);
  },
);

export async function login(email: string, password: string): Promise<Session> {
  const { data } = await api.post<Session>('/auth/login', { email, password });
  return data;
}

export async function fetchReceipts(): Promise<{ receipts: WarehouseReceipt[]; kpis: Kpis }> {
  const { data } = await api.get<unknown>('/receipts');
  if (
    !isRecord(data) ||
    !Array.isArray(data.receipts) ||
    !data.receipts.every(isWarehouseReceipt) ||
    !isKpis(data.kpis)
  ) {
    throw new Error(
      'The API returned outdated receipt data. Run `npm run seed` from the server folder to rebuild the demo records; this resets demo receipts, pledges, and custody events.',
    );
  }
  return { receipts: data.receipts, kpis: data.kpis };
}

export async function submitPledge(payload: PledgeRequest): Promise<PledgeOutcome> {
  try {
    const { data } = await api.post<{
      status: 'PLEDGE_APPROVED';
      receipt: WarehouseReceipt;
      pledge: ActivePledge;
      lienCertificate: LienCertificate;
      event: CustodyEvent;
    }>('/receipts/pledge', payload);

    return {
      kind: 'approved',
      code: 'PLEDGE_APPROVED',
      receipt: data.receipt,
      pledge: data.pledge,
      lienCertificate: data.lienCertificate,
      event: data.event,
    };
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      const { status, data } = err.response;
      const body = (data ?? {}) as Record<string, unknown>;

      if (status === 409 || body.code === 'DOUBLE_PLEDGE_DETECTED') {
        return {
          kind: 'double-pledge',
          code: 'DOUBLE_PLEDGE_DETECTED',
          enforcedBy: String(body.enforcedBy ?? 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)'),
          message: String(body.message ?? 'Receipt already has an active pledge.'),
          existingPledge: (body.existingPledge as ActivePledge | null) ?? null,
          event: body.event as CustodyEvent | undefined,
        };
      }

      if (status === 422 || body.code === 'INTEGRITY_HASH_MISMATCH') {
        return {
          kind: 'tamper',
          code: 'INTEGRITY_HASH_MISMATCH',
          message: String(body.message ?? 'Submitted collateral fields failed SHA-256 check.'),
          expectedHash: String(body.expectedHash ?? ''),
          computedHash: String(body.computedHash ?? ''),
          fieldDiff: (body.fieldDiff as FieldDiff[]) ?? [],
          event: body.event as CustodyEvent | undefined,
        };
      }

      return {
        kind: 'error',
        code: String(body.code ?? 'REQUEST_FAILED'),
        message: String(body.message ?? err.message),
      };
    }

    return {
      kind: 'error',
      code: 'NETWORK_ERROR',
      message: errorMessage(err),
    };
  }
}

export async function releasePledge(
  receiptNumber: string,
  actorName?: string,
): Promise<ReleaseResponse> {
  const { data } = await api.post<ReleaseResponse>(
    `/receipts/${encodeURIComponent(receiptNumber)}/release`,
    actorName ? { actorName } : {},
  );
  return data;
}

export async function fetchAudit(receiptNumber: string): Promise<AuditResponse> {
  const { data } = await api.get<AuditResponse>(
    `/receipts/${encodeURIComponent(receiptNumber)}/audit`,
  );
  return data;
}

export async function resetDemo(): Promise<{ status: string; receipts: number }> {
  const { data } = await api.post<{ status: string; receipts: number }>('/demo/reset');
  return data;
}

export function errorCode(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { code?: string } | undefined;
    return body?.code || (error.response ? 'REQUEST_FAILED' : 'NETWORK_ERROR');
  }
  return 'REQUEST_FAILED';
}

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    return body?.message || error.message || 'Unable to reach PledgeLock API';
  }
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Unable to reach PledgeLock API';
}
