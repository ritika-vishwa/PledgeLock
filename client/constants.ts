import type { RoleConfig, RoleId, Workspace } from './types';

export const DEMO_RECEIPT = 'WR-2026-8841';
export const DEFAULT_LTV = 70;
export const LTV_REVIEW_THRESHOLD = 60;
export const WORKSPACES: Array<{ id: Workspace; key: string; label: string }> = [
  { id: 'pledge', key: '1', label: 'Pledge Terminal' },
  { id: 'ledger', key: '2', label: 'Custody Ledger' },
  { id: 'registry', key: '3', label: 'Registry' },
];
export const ROLES: RoleConfig[] = [
  { id: 'LENDER_A', label: 'SBI Lending', lenderId: 'SBI-001', lenderName: 'State Bank of India', tone: 'emerald' },
  { id: 'LENDER_B', label: 'HDFC Lending', lenderId: 'HDFC-002', lenderName: 'HDFC Bank', tone: 'amber' },
  { id: 'AUDITOR', label: 'Auditor', lenderName: 'Independent Auditor', tone: 'zinc' },
];
export function getRole(id: RoleId): RoleConfig { return ROLES.find((role) => role.id === id) ?? ROLES[0]; }
