import { useCallback, useEffect, useState } from 'react';
import { errorMessage, fetchReceipts } from './api';
import type { Kpis, Receipt } from './types';

export function useReceipts() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [kpis, setKpis] = useState<Kpis>({ totalLockedINR: 0, blockedDoublePledges: 0, tamperAttempts: 0, pledgedCount: 0, availableCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => { setLoading(true); try { const data = await fetchReceipts(); setReceipts(data.receipts); setKpis(data.kpis); setError(null); } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); } }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return { receipts, kpis, loading, error, refresh };
}
