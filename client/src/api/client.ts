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

export async function fetchReceipts(): Promise<{ receipts: WarehouseReceipt[]; kpis: Kpis }> {
  const { data } = await api.get<{ receipts: WarehouseReceipt[]; kpis: Kpis }>('/receipts');
  return data;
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

export const generateIncidentBrief = async (payload: Record<string, unknown>) => {
  const { data } = await api.post('/receipts/incident-brief', payload);
  return data as { brief: string; source: 'featherless-ai' | 'deterministic-fallback' };
};

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    return body?.message || error.message || 'Unable to reach PledgeLock API';
  }
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Unable to reach PledgeLock API';
}
