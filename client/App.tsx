import { useCallback, useEffect, useState } from 'react';
import { errorMessage, resetDemo } from './api';
import TopBar from './TopBar';
import { WORKSPACES } from './constants';
import { usePreferences } from './usePreferences';
import { useReceipts } from './useReceipts';
import AuditTimeline from './AuditTimeline';
import PledgeTerminal from './PledgeTerminal';
import Registry from './Registry';
import type { RoleId, Workspace } from './types';

function cycle(current: Workspace, step: 1 | -1): Workspace {
  const i = WORKSPACES.findIndex((w) => w.id === current);
  return WORKSPACES[(i + step + WORKSPACES.length) % WORKSPACES.length].id;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable;
}

export default function App() {
  const { prefs, setAccent, setDensity } = usePreferences();
  const { receipts, kpis, loading, error, refresh } = useReceipts();

  const [workspace, setWorkspace] = useState<Workspace>('pledge');
  const [role, setRole] = useState<RoleId>('LENDER_A');
  const [selected, setSelected] = useState<string | null>(null);
  const [searchFocusTick, setSearchFocusTick] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeNumber = selected ?? receipts[0]?.receiptNumber ?? null;

  const inspect = useCallback((receiptNumber: string) => {
    setSelected(receiptNumber);
    setWorkspace('ledger');
  }, []);

  const handleReset = async () => {
    setResetting(true);
    setNotice(null);
    try {
      await resetDemo();
      setSelected(null);
      setResetKey((k) => k + 1);
      await refresh();
    } catch (err) {
      setNotice(errorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return; // let modals own the keyboard
      if (isTyping(e.target)) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        setWorkspace((w) => cycle(w, e.shiftKey ? -1 : 1));
      } else if (e.key === '/') {
        e.preventDefault();
        setWorkspace('registry');
        setSearchFocusTick((n) => n + 1);
      } else {
        const tab = WORKSPACES.find((w) => w.key === e.key);
        if (tab) setWorkspace(tab.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const banner = error ?? notice;

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        role={role}
        onRoleChange={setRole}
        workspace={workspace}
        onWorkspaceChange={setWorkspace}
        prefs={prefs}
        onAccent={setAccent}
        onDensity={setDensity}
        onReset={() => void handleReset()}
        resetting={resetting}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-4">
        {banner && (
          <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            <span>{banner}</span>
            <button type="button" onClick={() => void refresh()} className="btn border-rose-500/40 py-1 text-rose-200 hover:bg-rose-500/15">
              Retry
            </button>
          </div>
        )}

        {loading && receipts.length === 0 && <p className="text-sm text-zinc-500">Loading registry…</p>}
        {!loading && !error && receipts.length === 0 && (
          <p className="text-sm text-zinc-400">The registry is empty. Select Reset Demo to mint the sample e-NWRs.</p>
        )}

        {receipts.length > 0 && (
          <>
            {/* Kept mounted so the last interlock result survives tab switches. */}
            <div className={workspace === 'pledge' ? '' : 'hidden'}>
              <PledgeTerminal
                key={resetKey}
                receipts={receipts}
                activeNumber={activeNumber}
                role={role}
                onSelectReceipt={setSelected}
                onRoleChange={setRole}
                onRefresh={refresh}
                onInspect={inspect}
              />
            </div>
            {workspace === 'ledger' && (
              <AuditTimeline key={resetKey} receipts={receipts} receiptNumber={activeNumber} onSelect={setSelected} />
            )}
            {workspace === 'registry' && (
              <Registry receipts={receipts} kpis={kpis} focusSignal={searchFocusTick} onInspect={inspect} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
