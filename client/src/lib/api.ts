import axios from 'axios';
import type {
  ApiErrorShape,
  AuthUser,
  ChainHealthResponse,
  FlagEventRecord,
  Pledge,
  ProofPackBundle,
  ReceiptDetailResponse,
  ReceiptVerifyResponse,
  SystemKeysInfo,
  WarehouseReceipt,
} from '../types/api';

function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return '/api';
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

const TOKEN_KEY = 'pledgelock.access.v1';

function setSessionToken(token?: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

function getSessionToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export const http = axios.create({
  baseURL: resolveApiBaseUrl(),
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = getSessionToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      setSessionToken(null);
    }
    return Promise.reject(err);
  },
);

export function toApiError(err: unknown): ApiErrorShape {
  if (axios.isAxiosError(err) && err.response) {
    const data = err.response.data as Partial<ApiErrorShape> | undefined;
    if (data?.code && data?.message) {
      return {
        code: data.code,
        message: data.message,
        detail: data.detail,
      };
    }
    return {
      code: `HTTP_${err.response.status}`,
      message: err.message || 'Request failed.',
    };
  }
  if (err instanceof Error) {
    return { code: 'CLIENT_ERROR', message: err.message };
  }
  return { code: 'NETWORK_ERROR', message: 'Unable to reach PledgeLock API.' };
}

export const api = {
  // Auth
  login: async (email: string, password: string) => {
    const { data } = await http.post<{ user: AuthUser; accessToken?: string }>(
      '/auth/login',
      { email, password },
    );
    if (data.accessToken) setSessionToken(data.accessToken);
    return data.user;
  },
  register: async (payload: {
    name: string;
    orgName: string;
    email: string;
    password: string;
    role: AuthUser['role'];
  }) => {
    const { data } = await http.post<{ user: AuthUser; accessToken?: string }>(
      '/auth/register',
      payload,
    );
    if (data.accessToken) setSessionToken(data.accessToken);
    return data.user;
  },
  logout: async () => {
    setSessionToken(null);
    await http.post('/auth/logout').catch(() => undefined);
  },
  me: async () => {
    const { data } = await http.get<{ user: AuthUser }>('/auth/me');
    return data.user;
  },
  demoUsers: async () => {
    const { data } = await http.get<{ users: AuthUser[] }>('/auth/demo-users');
    return data.users;
  },

  // Receipts
  listReceipts: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const { data } = await http.get<{
      receipts: WarehouseReceipt[];
      total: number;
      page: number;
      limit: number;
      kpis: {
        totalReceipts: number;
        activePledges: number;
        totalCollateralValueINR: number;
        flagCount: number;
      };
    }>('/receipts', { params });
    return data;
  },
  createReceipt: async (payload: {
    receiptNumber: string;
    commodity: string;
    quantityMT: number;
    warehouseLocation: string;
    declaredValueINR: number;
  }) => {
    const { data } = await http.post<{
      receipt: WarehouseReceipt;
      fingerprint: string;
      signature: string;
      publicKey: string;
    }>('/receipts', payload);
    return data;
  },
  getReceiptDetail: async (id: string) => {
    const { data } = await http.get<ReceiptDetailResponse>(`/receipts/${encodeURIComponent(id)}`);
    return data;
  },
  verifyReceipt: async (id: string) => {
    const { data } = await http.get<ReceiptVerifyResponse>(
      `/receipts/${encodeURIComponent(id)}/verify`,
    );
    return data;
  },

  // Pledges
  listPledges: async (params?: {
    status?: string;
    lender?: string;
    receiptId?: string;
    sortBy?: string;
    order?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }) => {
    const { data } = await http.get<{
      pledges: Pledge[];
      total: number;
      page: number;
      limit: number;
    }>('/pledges', { params });
    return data;
  },
  getPledge: async (id: string) => {
    const { data } = await http.get<{
      pledge: Pledge;
      receipt: WarehouseReceipt;
      events: ReceiptDetailResponse['events'];
      settings: { maxLtvPercent: number; fourEyesEnabled: boolean; fourEyesThresholdINR: number };
    }>(`/pledges/${encodeURIComponent(id)}`);
    return data;
  },
  createPledge: async (payload: {
    receiptId: string;
    amountINR: number;
    submittedFields?: {
      commodity?: string;
      quantityMT?: number;
      warehouseLocation?: string;
      declaredValueINR?: number;
    };
  }) => {
    const { data } = await http.post<{ pledge: Pledge }>('/pledges', payload);
    return data.pledge;
  },
  transitionPledge: async (
    id: string,
    body: {
      targetStatus: 'custody_confirmed' | 'verified' | 'active' | 'defaulted';
      checklist?: {
        goodsPresent: boolean;
        sealIntact: boolean;
        quantityMatches: boolean;
      };
    },
  ) => {
    const { data } = await http.post<{ pledge: Pledge }>(
      `/pledges/${encodeURIComponent(id)}/transition`,
      body,
    );
    return data.pledge;
  },
  releasePledge: async (id: string) => {
    const { data } = await http.post<{ pledge: Pledge }>(
      `/pledges/${encodeURIComponent(id)}/release`,
    );
    return data.pledge;
  },

  // Audit & Proof Pack
  listFlags: async (params?: { type?: string; actor?: string; from?: string; to?: string }) => {
    const { data } = await http.get<{ flags: FlagEventRecord[]; total: number }>(
      '/audit/flags',
      { params },
    );
    return data;
  },
  chainHealth: async () => {
    const { data } = await http.get<ChainHealthResponse>('/audit/chain-health');
    return data;
  },
  exportProofPack: async (receiptId: string) => {
    const { data } = await http.post<ProofPackBundle>(
      `/proofpack/${encodeURIComponent(receiptId)}`,
    );
    return data;
  },

  // Public Registry
  checkRegistry: async (fingerprint: string) => {
    const { data } = await http.get<{
      status: 'NOT_PLEDGED' | 'PLEDGED' | 'TAMPERED';
      checkedAt: string;
      receiptNumber?: string;
      fingerprint?: string;
      commodity?: string;
      lenderOrgName?: string;
      pledgedAt?: string;
      workflowState?: string;
      expectedFingerprint?: string;
      actualFingerprint?: string;
    }>('/registry/check', { params: { fingerprint } });
    return data;
  },

  // Settings & Demo
  getSettings: async () => {
    const { data } = await http.get<SystemKeysInfo>('/settings/keys');
    return data;
  },
  rotateKeys: async () => {
    const { data } = await http.post<SystemKeysInfo>('/settings/keys/rotate');
    return data;
  },
  updateFourEyes: async (payload: { fourEyesEnabled: boolean; fourEyesThresholdINR: number }) => {
    const { data } = await http.post<{
      fourEyesEnabled: boolean;
      fourEyesThresholdINR: number;
    }>('/settings/4eyes', payload);
    return data;
  },
  resetDemo: async () => {
    const { data } = await http.post('/demo/reset');
    return data;
  },
  generateIncidentBrief: async (payload: Record<string, unknown>) => {
    const { data } = await http.post<{
      brief: string;
      source: 'featherless-ai' | 'deterministic-fallback';
    }>('/receipts/incident-brief', payload);
    return data;
  },
};
