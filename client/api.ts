import type { ActivePledge, AuditResponse, CustodyEvent, Kpis, PledgeOutcome, PledgeRequest, Receipt } from './types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw data;
  return data as T;
}

export async function fetchReceipts(): Promise<{ receipts: Receipt[]; kpis: Kpis }> { return request('/api/receipts'); }
export async function submitPledge(payload: PledgeRequest): Promise<PledgeOutcome> {
  try {
    const raw = await request<Record<string, unknown>>('/api/receipts/pledge', { method: 'POST', body: JSON.stringify(payload) });
    if (raw.status === 'PLEDGE_APPROVED') {
      const lien = raw.lienCertificate as { receiptNumber: string; genesisHash: string; lenderId: string; lenderName: string; loanAmountINR: number; pledgedAt: string; lienCertificateHash: string }; 
      const event = raw.event as CustodyEvent;
      return { kind: 'approved', status: 'PLEDGE_APPROVED', certificate: lien, sequence: event?.sequence, eventHash: event?.eventHash };
    }
    return raw as unknown as PledgeOutcome;
  } catch (error) {
    const raw = error as Record<string, unknown>;
    if (raw.status === 'DOUBLE_PLEDGE_DETECTED') return { kind: 'double-pledge', message: String(raw.message ?? ''), activePledge: raw.activePledge as ActivePledge, attemptedBy: String((raw.attemptedBy as string) ?? ''), eventHash: (raw.event as CustodyEvent)?.eventHash };
    if (raw.status === 'INTEGRITY_HASH_MISMATCH') return { kind: 'tamper', message: String(raw.message ?? ''), expectedHash: String(raw.expectedHash ?? ''), submittedHash: String(raw.submittedHash ?? ''), fieldDiffs: (raw.fieldDiffs ?? []) as Array<{ field: string; expected: unknown; submitted: unknown }>, eventHash: (raw.event as CustodyEvent)?.eventHash };
    if (raw.status === 'RECEIPT_NOT_AVAILABLE') return { kind: 'unavailable', message: String(raw.message ?? '') };
    return { kind: 'error', message: String(raw.message ?? 'Unable to submit pledge') };
  }
}
export async function fetchAudit(receiptNumber: string): Promise<AuditResponse> { return request(`/api/receipts/${encodeURIComponent(receiptNumber)}/audit`); }
export async function resetDemo(): Promise<{ status: string }> { return request('/api/demo/reset', { method: 'POST' }); }
export function errorMessage(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) return String((error as { message: unknown }).message);
  return 'Unable to reach PledgeLock';
}
