import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const DESIGN = {
  colors: {
    base: '#09090b',
    surface: '#111113',
    elevated: '#151518',
    text: '#fafafa',
    muted: '#92929a',
    border: 'rgba(255,255,255,0.09)',
    emerald: '#10b981',
    red: '#f43f5e',
    amber: '#f59e0b',
  },
} as const;

export type StatusTone = 'emerald' | 'red' | 'amber' | 'slate';

export const STATUS_META: Record<string, { label: string; tone: StatusTone }> = {
  available: { label: 'AVAILABLE', tone: 'slate' },
  in_flight: { label: 'IN FLIGHT', tone: 'amber' },
  pledged: { label: 'PLEDGED', tone: 'emerald' },
  released: { label: 'RELEASED', tone: 'amber' },
  requested: { label: 'REQUESTED', tone: 'amber' },
  custody_confirmed: { label: 'CUSTODY CONFIRMED', tone: 'amber' },
  verified: { label: 'VERIFIED', tone: 'emerald' },
  active: { label: 'ACTIVE', tone: 'emerald' },
  defaulted: { label: 'DEFAULTED', tone: 'red' },
  DOUBLE_PLEDGE_ATTEMPT: { label: 'DOUBLE-PLEDGE ATTEMPT', tone: 'red' },
  RECEIPT_HASH_MISMATCH: { label: 'RECEIPT HASH MISMATCH', tone: 'red' },
  LTV_POLICY_BREACH: { label: 'LTV POLICY BREACH', tone: 'amber' },
  NOT_PLEDGED: { label: 'NOT PLEDGED', tone: 'emerald' },
  PLEDGED: { label: 'PLEDGED', tone: 'amber' },
  TAMPERED: { label: 'TAMPERED', tone: 'red' },
};

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatCrores(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0.00 Cr';
  return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
}

export function formatDateTime(iso?: string | Date | null): string {
  if (!iso) return '—';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '—';
  return (
    new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }).format(d) + ' IST'
  );
}

export function daysSince(iso?: string | Date | null): number {
  if (!iso) return 0;
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000));
}
