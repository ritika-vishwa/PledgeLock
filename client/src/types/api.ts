export type UserRole = 'lender' | 'warehouse' | 'auditor';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  orgName: string;
  role: UserRole;
}

export interface ApiErrorShape {
  code: string;
  message: string;
  detail?: Record<string, unknown>;
}

export type ReceiptStatus = 'available' | 'in_flight' | 'pledged' | 'released';
export type PledgeStatus =
  | 'requested'
  | 'custody_confirmed'
  | 'verified'
  | 'active'
  | 'released'
  | 'defaulted';

export interface WarehouseReceipt {
  _id: string;
  receiptNumber: string;
  commodity: string;
  quantityMT: number;
  warehouseLocation: string;
  declaredValueINR: number;
  issuerName: string;
  issuedAt: string;
  receiptFingerprint: string;
  signature: string;
  publicKey: string;
  currentHeadHash: string;
  status: ReceiptStatus;
  activePledge?: Pledge | null;
  createdAt?: string;
}

export interface CustodyChecklist {
  goodsPresent: boolean;
  sealIntact: boolean;
  quantityMatches: boolean;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
}

export interface Pledge {
  _id: string;
  receiptId: string;
  receiptNumber: string;
  receiptFingerprint: string;
  makerUserId: string;
  makerName: string;
  checkerUserId?: string | null;
  checkerName?: string | null;
  lenderOrgName: string;
  amountINR: number;
  ltvPercent: number;
  status: PledgeStatus;
  custodyChecklist?: CustodyChecklist;
  fourEyesId?: string | null;
  disbursedAt?: string | null;
  pledgedAt: string;
  releasedAt?: string | null;
  createdAt?: string;
  receipt?: Pick<
    WarehouseReceipt,
    'receiptNumber' | 'commodity' | 'declaredValueINR' | 'warehouseLocation' | 'quantityMT'
  > | null;
}

export interface CustodyEventRecord {
  _id: string;
  receiptId: string;
  receiptNumber: string;
  sequence: number;
  eventType: string;
  actorName: string;
  actorRole: string;
  location: string;
  payload: Record<string, unknown>;
  prevHash: string;
  hash: string;
  timestamp: string;
}

export interface FlagEventRecord {
  _id: string;
  receiptId: string;
  receiptNumber: string;
  type: 'DOUBLE_PLEDGE_ATTEMPT' | 'RECEIPT_HASH_MISMATCH' | 'LTV_POLICY_BREACH';
  actorName: string;
  actorEmail?: string;
  lenderOrgName?: string;
  detail: Record<string, unknown>;
  timestamp: string;
}

export interface ChainVerification {
  valid: boolean;
  checkedCount: number;
  brokenAtSequence: number | null;
}

export interface ReceiptDetailResponse {
  receipt: WarehouseReceipt;
  pledges: Pledge[];
  events: CustodyEventRecord[];
  flags: FlagEventRecord[];
  verification: {
    fingerprintValid: boolean;
    signatureValid: boolean;
    chainVerification: ChainVerification;
    expectedFingerprint: string;
    actualFingerprint: string;
    canonicalPayload: Record<string, unknown>;
  };
}

export interface ReceiptVerifyResponse {
  receiptNumber: string;
  fingerprintValid: boolean;
  signatureValid: boolean;
  chainVerification: ChainVerification;
  headHashMatches: boolean;
  expectedFingerprint: string;
  actualFingerprint: string;
  publicKey: string;
  signature: string;
  canonicalPayload: Record<string, unknown>;
}

export interface ChainHealthItem {
  receiptId: string;
  receiptNumber: string;
  commodity: string;
  status: ReceiptStatus;
  eventCount: number;
  fingerprintValid: boolean;
  signatureValid: boolean;
  chainVerification: ChainVerification;
  healthy: boolean;
}

export interface ChainHealthResponse {
  totalReceipts: number;
  verifiedCount: number;
  brokenCount: number;
  blockedFlagsCount?: number;
  receipts: ChainHealthItem[];
}

export interface StructuredIncidentBrief {
  incidentCode: string;
  incidentType: string;
  actor: string;
  receiptId: string;
  summary: string;
  priorEncumbrance?: string;
  expectedHash?: string;
  submittedHash?: string;
  recommendedAction: string;
  timestampIST: string;
}

export interface IncidentBriefResponse {
  brief: string;
  structured?: StructuredIncidentBrief;
  source: 'featherless-ai' | 'deterministic-fallback';
}

export interface ProofPackBundle {
  pledgelock_version: string;
  exported_at: string;
  receipt: Record<string, unknown>;
  fingerprint: string;
  signature: string;
  public_key: string;
  custody_chain: Array<{
    sequence: number;
    prevHash: string;
    hash: string;
    eventType: string;
    timestamp: string;
    actor: string;
    payload: Record<string, unknown>;
  }>;
  verification_instructions: string;
}

export interface SystemKeysInfo {
  activeKeyId: string;
  publicKeyBase64: string;
  keyFingerprint: string;
  rotatedAt: string;
  fourEyesEnabled: boolean;
  fourEyesThresholdINR: number;
  maxLtvPercent: number;
}
