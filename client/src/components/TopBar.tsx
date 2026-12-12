import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Check,
  ChevronDown,
  LogOut,
  RotateCcw,
  Settings2,
  ShieldCheck,
} from 'lucide-react';
import type { SessionUser } from '../utils/auth';
import { ROLE_OPTIONS } from '../utils/format';
import type {
  AccentColor,
  DensityMode,
  Preferences,
  RoleId,
  WorkspaceRoute,
} from '../types/pledge';

interface TopBarProps {
  currentPath: string;
  onNavigate: (to: string) => void;
  role: RoleId;
  onRoleChange: (role: RoleId) => void;
  prefs: Preferences;
  onAccentChange: (accent: AccentColor) => void;
  onDensityChange: (density: DensityMode) => void;
  onReset: () => void;
  resetting: boolean;
  /** Signed-in user. When set, the demo role switcher is replaced by their identity. */
  user?: SessionUser | null;
  onLogout?: () => void;
}

const NAV_TABS: Array<{ path: WorkspaceRoute; num: string; label: string }> = [
  { path: '/terminal', num: '01', label: 'Pledge Terminal' },
  { path: '/ledger', num: '02', label: 'Custody Ledger' },
  { path: '/registry', num: '03', label: 'Registry' },
];

const ACCENT_OPTIONS: Array<{ id: AccentColor; label: string; color: string }> = [
  { id: 'emerald', label: 'EMR', color: '#10b981' },
  { id: 'cyan', label: 'CYN', color: '#06b6d4' },
  { id: 'amber', label: 'AMB', color: '#f59e0b' },
  { id: 'violet', label: 'VLT', color: '#8b5cf6' },
];

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="eyebrow">
      <span className="eyebrow-line" />
      {children}
    </div>
  );
}

export function Status({
  children,
  tone = 'green',
}: {
  children: ReactNode;
  tone?: 'green' | 'red' | 'amber' | 'neutral';
}) {
  return (
    <span className={`status status-${tone}`}>
      <span className="status-dot" />
      {children}
    </span>
  );
}

export default function TopBar({
  currentPath,
  onNavigate,
  role,
  onRoleChange,
  prefs,
  onAccentChange,
  onDensityChange,
  onReset,
  resetting,
  user,
  onLogout,
}: TopBarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [settingsOpen]);

  return (
    <>
      <header className="topbar">
        <a
          className="brand"
          href="/"
          aria-label="PledgeLock home"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
        >
          <span className="brand-mark">
            <ShieldCheck size={18} />
          </span>
          <span>
            PLEDGE<span className="brand-light">LOCK</span>
          </span>
          <span className="brand-divider" />
          <span className="brand-sub">
            INSTITUTIONAL
            <br />
            CONSOLE
          </span>
        </a>

        <div className="top-assurances">
          <span>
            <i /> SHA-256 LOCKED
          </span>
          <span>
            <i /> PARTIAL UNIQUE INDEX
          </span>
          <span>
            <i /> ZERO DOUBLE-PLEDGE
          </span>
          <span>
            <i /> AUDIT READY
          </span>
        </div>

        <div className="top-actions">
          <span className="demo-indicator">
            <i /> MONGODB REGISTRY
          </span>

          {user ? (
            <div className="role-select" title={user.email}>
              <span className={user.role === 'AUDITOR' ? 'role-dot auditor' : 'role-dot'} />
              <span style={{ fontSize: 11, padding: '0 6px' }}>{user.lenderName}</span>
            </div>
          ) : (
            <label className="role-select">
              <span className="sr-only">Select actor role</span>
              <span className={role === 'AUDITOR' ? 'role-dot auditor' : 'role-dot'} />
              <select
                value={role}
                onChange={(e) => onRoleChange(e.target.value as RoleId)}
                aria-label="Actor role"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} />
            </label>
          )}

          {user && onLogout && (
            <button type="button" className="reset-button" onClick={onLogout} title="Sign out">
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          )}

          <div className="settings-wrap" ref={menuRef}>
            <button
              type="button"
              className="icon-button"
              aria-label="Preferences"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen((v) => !v)}
            >
              <Settings2 size={16} />
            </button>

            {settingsOpen && (
              <div className="settings-menu" role="region" aria-label="Display preferences">
                <strong>DISPLAY PREFERENCES</strong>
                <button
                  type="button"
                  onClick={() =>
                    onDensityChange(prefs.density === 'compact' ? 'comfortable' : 'compact')
                  }
                >
                  <span>Compact density</span>
                  <span style={{ color: 'var(--primary)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: 10 }}>
                    {prefs.density === 'compact' ? 'ON' : 'OFF'}
                  </span>
                </button>

                <div className="settings-divider" />
                <strong>ACCENT COLOR</strong>
                <div className="accent-grid">
                  {ACCENT_OPTIONS.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      className={prefs.accent === acc.id ? 'accent-chip active' : 'accent-chip'}
                      onClick={() => onAccentChange(acc.id)}
                      title={acc.id}
                    >
                      <span className="accent-swatch" style={{ background: acc.color }} />
                      {prefs.accent === acc.id && <Check size={10} />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="reset-button"
            onClick={onReset}
            disabled={resetting}
            title="Reset MongoDB demo receipts and custody chains"
          >
            <RotateCcw size={14} className={resetting ? 'animate-spin' : ''} />
            <span>{resetting ? 'Resetting…' : 'Reset Demo'}</span>
          </button>
        </div>
      </header>

      <div className="navigation">
        <div className="nav-inner">
          <nav aria-label="Main navigation">
            {NAV_TABS.map((tab) => (
              <a
                key={tab.path}
                href={tab.path}
                className={currentPath === tab.path ? 'nav-link active' : 'nav-link'}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(tab.path);
                }}
              >
                <span>{tab.num}</span>
                {tab.label}
              </a>
            ))}
          </nav>

          <div className="nav-right">
            <span>
              <span className="green-dot" /> ENGINE ONLINE
            </span>
            <span className="nav-key">TAB</span>
            <span>to navigate</span>
          </div>
        </div>
      </div>
    </>
  );
}