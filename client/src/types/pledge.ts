export type RoleId = 'LENDER_A' | 'LENDER_B' | 'AUDITOR';

export interface RoleOption {
  id: RoleId;
  label: string;
  lenderId?: string;
  lenderName: string;
  canPledge: boolean;
}

export type AccentColor = 'emerald' | 'cyan' | 'amber' | 'violet';
export type DensityMode = 'comfortable' | 'compact';

export interface Preferences {
  accent: AccentColor;
  density: DensityMode;
}

export type WorkspaceRoute = '/' | '/login' | '/terminal' | '/ledger' | '/registry';

export type ReceiptStatus = 'AVAILABLE' | 'PLEDGED' | 'RELEASED';

export interface ActivePledge {
  _id?: string;
  receiptNumber?: string;
  lenderId: string;
  lenderName: string;
  loanAmountINR: number;
  lienCertificateHash: string;
  status?: 'ACTIVE' | 'RELEASED';
  pledgedAt: string;
  releasedAt?: string | null;
}

export interface WarehouseReceipt {
  _id?: string;
  receiptNumber: string;
  depositorName: string;
  warehouseId: string;
  commodity: string;
  quantityMT: number;
  valuationINR: number;
  genesisHash: string;
  currentHeadHash: string;
  status: ReceiptStatus;
  activePledge: ActivePledge | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Kpis {
  totalCollateralLockedINR: number;
  activeLiens: number;
  doublePledgesBlocked: number;
  tamperAttemptsPrevented: number;
}

export type CustodyEventType =
  | 'MINTED'
  | 'PLEDGE_APPROVED'
  | 'DOUBLE_PLEDGE_BLOCKED'
  | 'TAMPER_DETECTED'
  | 'PLEDGE_RELEASED';

export interface CustodyEvent {
  _id?: string;
  receiptNumber: string;
  sequence: number;
  eventType: CustodyEventType;
  actorName: string;
  payloadSnapshot: Record<string, unknown>;
  previousHash: string;
  eventHash: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChainVerification {
  valid: boolean;
  checkedCount: number;
  brokenAtSequence: number | null;
}

export interface AuditResponse {
  receipt: WarehouseReceipt;
  pledges: ActivePledge[];
  events: CustodyEvent[];
  chainVerification: ChainVerification;
  headHashMatches: boolean;
}

export interface PledgeRequest {
  receiptNumber: string;
  warehouseId: string;
  commodity: string;
  quantityMT: number;
  lenderId: string;
  lenderName: string;
  loanAmountINR: number;
}

export interface LienCertificate {
  receiptNumber: string;
  genesisHash: string;
  lenderId: string;
  lenderName: string;
  loanAmountINR: number;
  pledgedAt: string;
  lienCertificateHash: string;
}

export interface FieldDiff {
  field: string;
  expected: string | number;
  submitted: string | number;
}

export type PledgeOutcome =
  | {
      kind: 'approved';
      code: 'PLEDGE_APPROVED';
      receipt: WarehouseReceipt;
      pledge: ActivePledge;
      lienCertificate: LienCertificate;
      event: CustodyEvent;
    }
  | {
      kind: 'double-pledge';
      code: 'DOUBLE_PLEDGE_DETECTED';
      enforcedBy: string;
      message: string;
      existingPledge: ActivePledge | null;
      event?: CustodyEvent;
    }
  | {
      kind: 'tamper';
      code: 'INTEGRITY_HASH_MISMATCH';
      message: string;
      expectedHash: string;
      computedHash: string;
      fieldDiff: FieldDiff[];
      event?: CustodyEvent;
    }
  | {
      kind: 'error';
      code: string;
      message: string;
    };

export interface ReleaseResponse {
  status: 'PLEDGE_RELEASED';
  receipt: WarehouseReceipt;
  releasedPledge: ActivePledge;
  event: CustodyEvent;
}
