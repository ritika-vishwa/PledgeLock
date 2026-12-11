import type { RoleId, RoleOption } from '../types/pledge';

export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'LENDER_A',
    label: 'Lender A: SBI',
    lenderId: 'LENDER_SBI',
    lenderName: 'Lender A: SBI',
    canPledge: true,
  },
  {
    id: 'LENDER_B',
    label: 'Lender B: HDFC',
    lenderId: 'LENDER_HDFC',
    lenderName: 'Lender B: HDFC',
    canPledge: true,
  },
  {
    id: 'AUDITOR',
    label: 'Regulator Auditor',
    lenderId: 'AUDITOR',
    lenderName: 'Regulator Auditor',
    canPledge: false,
  },
];

export function getRoleConfig(roleId: RoleId): RoleOption {
  return ROLE_OPTIONS.find((r) => r.id === roleId) ?? ROLE_OPTIONS[0];
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatCrores(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0.00 Cr';
  const crores = amount / 10_000_000;
  return `₹${crores.toFixed(2)} Cr`;
}

export function shortHash(hash: string | undefined | null, head = 12, tail = 6): string {
  if (!hash) return '—';
  if (hash.length <= head + tail + 3) return hash;
  return `${hash.slice(0, head)}...${hash.slice(-tail)}`;
}

export function formatTimestamp(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).toUpperCase() + ' IST'
  );
}
