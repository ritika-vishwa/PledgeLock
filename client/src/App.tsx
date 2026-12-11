import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, ShieldEllipsis } from 'lucide-react';
import { errorMessage, fetchReceipts, resetDemo } from './api/client';
import TopBar from './components/TopBar';
import CustodyLedgerPage from './pages/CustodyLedgerPage';
import LandingPage from './pages/LandingPage';
import PledgeTerminalPage from './pages/PledgeTerminalPage';
import RegistryPage from './pages/RegistryPage';
import type {
  AccentColor,
  DensityMode,
  Kpis,
  Preferences,
  RoleId,
  WarehouseReceipt,
  WorkspaceRoute,
} from './types/pledge';

const PREFS_KEY = 'pledgelock.preferences.v1';
const WORKSPACE_ROUTES: WorkspaceRoute[] = ['/terminal', '/ledger', '/registry'];

const DEFAULT_KPIS: Kpis = {
  totalCollateralLockedINR: 0,
  activeLiens: 0,
  doublePledgesBlocked: 0,
  tamperAttemptsPrevented: 0,
};

function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { accent: 'emerald', density: 'comfortable' };
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    const accent: AccentColor =
      parsed.accent && ['emerald', 'cyan', 'amber', 'violet'].includes(parsed.accent)
        ? parsed.accent
        : 'emerald';
    const density: DensityMode =
      parsed.density === 'compact' ? 'compact' : 'comfortable';
    return { accent, density };
  } catch {
    return { accent: 'emerald', density: 'comfortable' };
  }
}

function normalizePath(pathname: string): WorkspaceRoute {
  if (pathname === '/terminal' || pathname === '/ledger' || pathname === '/registry') {
    return pathname;
  }
  return '/';
}

function readReceiptFromUrl(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('receipt');
  } catch {
    return null;
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) ||
    target.isContentEditable
  );
}

export default function App() {
  const [path, setPath] = useState<WorkspaceRoute>(() =>
    normalizePath(window.location.pathname),
  );
  const [role, setRole] = useState<RoleId>('LENDER_A');
  const [prefs, setPrefs] = useState<Preferences>(loadPreferences);
  const [receipts, setReceipts] = useState<WarehouseReceipt[]>([]);
  const [kpis, setKpis] = useState<Kpis>(DEFAULT_KPIS);
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(readReceiptFromUrl);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);
  const [searchFocusTick, setSearchFocusTick] = useState(0);

  // Persist and apply accent & density preferences
  useEffect(() => {
    document.documentElement.dataset.accent = prefs.accent;
    document.documentElement.dataset.density = prefs.density;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    const nextPath = normalizePath(url.pathname);
    const receiptParam = url.searchParams.get('receipt');
    if (receiptParam) setSelectedReceipt(receiptParam);
    window.history.pushState({}, '', `${nextPath}${url.search}`);
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPath(normalizePath(window.location.pathname));
      const receiptParam = readReceiptFromUrl();
      if (receiptParam) setSelectedReceipt(receiptParam);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await fetchReceipts();
      setReceipts(data.receipts);
      setKpis(data.kpis);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleResetDemo = async () => {
    setResetting(true);
    setError(null);
    try {
      await resetDemo();
      setRole('LENDER_A');
      setSelectedReceipt(null);
      setResetCounter((c) => c + 1);
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  // Global keyboard shortcuts: Tab cycles workspaces, / focuses Registry search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (isTypingTarget(e.target)) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        const idx = WORKSPACE_ROUTES.indexOf(path);
        const step = e.shiftKey ? -1 : 1;
        const nextRoute =
          idx === -1
            ? WORKSPACE_ROUTES[0]
            : WORKSPACE_ROUTES[
                (idx + step + WORKSPACE_ROUTES.length) % WORKSPACE_ROUTES.length
              ];
        navigate(nextRoute);
      } else if (e.key === '/') {
        e.preventDefault();
        navigate('/registry');
        setSearchFocusTick((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [path, navigate]);

  const inspectLedger = useCallback(
    (receiptNumber: string) => {
      setSelectedReceipt(receiptNumber);
      navigate(`/ledger?receipt=${encodeURIComponent(receiptNumber)}`);
    },
    [navigate],
  );

  const sampleReceipt =
    receipts.find((r) => r.receiptNumber === 'WR-2026-8841') ?? receipts[0];

  return (
    <div className={prefs.density === 'compact' ? 'app compact' : 'app'}>
      <TopBar
        currentPath={path}
        onNavigate={navigate}
        role={role}
        onRoleChange={setRole}
        prefs={prefs}
        onAccentChange={(accent) => setPrefs((p) => ({ ...p, accent }))}
        onDensityChange={(density) => setPrefs((p) => ({ ...p, density }))}
        onReset={() => void handleResetDemo()}
        resetting={resetting}
      />

      {error && (
        <div className="wrap">
          <div role="alert" className="alert-banner">
            <span>{error}</span>
            <button type="button" onClick={() => void refresh()}>
              Retry
            </button>
          </div>
        </div>
      )}

      {path === '/' && (
        <LandingPage sampleReceipt={sampleReceipt} onNavigate={navigate} />
      )}

      {path === '/terminal' && (
        <PledgeTerminalPage
          receipts={receipts}
          activeReceiptNumber={selectedReceipt}
          onSelectReceipt={setSelectedReceipt}
          role={role}
          onRoleChange={setRole}
          onRefresh={refresh}
          onInspectLedger={inspectLedger}
          resetCounter={resetCounter}
        />
      )}

      {path === '/ledger' && (
        <CustodyLedgerPage
          receipts={receipts}
          activeReceiptNumber={selectedReceipt}
          onSelectReceipt={setSelectedReceipt}
          resetCounter={resetCounter}
        />
      )}

      {path === '/registry' && (
        <RegistryPage
          receipts={receipts}
          kpis={kpis}
          role={role}
          focusSearchSignal={searchFocusTick}
          onRefresh={refresh}
          onInspectChain={inspectLedger}
        />
      )}

      {loading && path !== '/' && receipts.length === 0 && (
        <div className="wrap" style={{ paddingBottom: 30, color: '#80808a', fontSize: 12 }}>
          Connecting to PledgeLock API…
        </div>
      )}

      <footer className="footer">
        <div>
          <ShieldEllipsis size={16} />
          <strong>PLEDGELOCK</strong>
          <span>© 2026 PledgeLock</span>
          <span className="footer-separator">/</span>
          <span>
            Real-time double-pledge and tamper detection for warehouse receipts.
          </span>
        </div>
        <div>
          <span>
            <i /> ALL SYSTEMS OPERATIONAL
          </span>
          <span>HACKODISHA 6.0</span>
          <ArrowUpRight size={13} />
        </div>
      </footer>
    </div>
  );
}
