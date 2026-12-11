export type RoleId = 'LENDER_A' | 'LENDER_AUDITOR' | 'AUDITOR' | 'LENDER_B';
export type Workspace = 'pledge' | 'ledger' | 'registry';
export type Accent = 'emerald' | 'cyan' | 'amber' | 'violet';
export type Density = 'comfortable' | 'compact';
export interface Preferences { accent: Accent; density: Density }
export interface RoleConfig { id: RoleId; label: string; lenderId?: string; lenderName: string; tone: 'emerald' | 'amber' | 'zinc' }
export interface ActivePledge { lenderId: string; lenderName: string; loanAmountINR: number; pledgedAt: string; lienCertificateHash: string }
export interface Receipt { receiptNumber: string; depositorName: string; warehouseId: string; commodity: string; quantityMT: number; valuationINR: number; genesisHash: string; currentHeadHash: string; status: 'AVAILABLE' | 'PLEDGED' | 'DISPUTED' | 'RELEASED'; activePledge: ActivePledge | null }
export interface Kpis { totalLockedINR: number; blockedDoublePledges: number; tamperAttempts: number; pledgedCount: number; availableCount: number }
export interface CustodyEvent { sequence: number; eventType: string; actorName: string; payloadSnapshot: Record<string, unknown>; previousHash: string; eventHash: string; createdAt?: string }
export interface AuditResponse { receipt: Receipt; events: CustodyEvent[]; chainVerification: { valid: boolean; brokenAtSequence: number | null }; headHashMatches: boolean }
export interface PledgeRequest { receiptNumber: string; warehouseId: string; commodity: string; quantityMT: number; lenderId: string; lenderName: string; loanAmountINR: number }
export type PledgeOutcome =
  | { kind: 'approved'; status: string; certificate: { receiptNumber: string; genesisHash: string; lenderId: string; lenderName: string; loanAmountINR: number; pledgedAt: string; lienCertificateHash: string }; sequence?: number; eventHash?: string }
  | { kind: 'double-pledge'; status?: string; message?: string; activePledge: ActivePledge; attemptedBy?: string; eventHash?: string }
  | { kind: 'tamper'; status?: string; message?: string; expectedHash: string; submittedHash: string; fieldDiffs: Array<{ field: string; expected: unknown; submitted: unknown }>; eventHash?: string }
  | { kind: 'unavailable'; status?: string; message?: string }
  | { kind: 'error'; status?: string; message?: string };
