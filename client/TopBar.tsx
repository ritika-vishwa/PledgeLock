import { ClipboardCheck, Hash, Loader2, Lock, RotateCcw, ShieldCheck, Zap, type LucideIcon } from 'lucide-react';
import { ROLES, WORKSPACES } from './constants';
import type { Accent, Density, Preferences, RoleConfig, RoleId, Workspace } from './types';
import PreferencesPopover from './PreferencesPopover';

interface Props {
  role: RoleId;
  onRoleChange: (role: RoleId) => void;
  workspace: Workspace;
  onWorkspaceChange: (workspace: Workspace) => void;
  prefs: Preferences;
  onAccent: (accent: Accent) => void;
  onDensity: (density: Density) => void;
  onReset: () => void;
  resetting: boolean;
}

const BADGES: { icon: LucideIcon; label: string }[] = [
  { icon: Hash, label: 'SHA-256 LOCKED' },
  { icon: Zap, label: 'ATOMIC WRITE' },
  { icon: ShieldCheck, label: 'ZERO DOUBLE-PLEDGE' },
  { icon: ClipboardCheck, label: 'AUDIT READY' },
];

const ROLE_ACTIVE: Record<RoleConfig['tone'], string> = {
  emerald: 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/60 bg-amber-500/10 text-amber-300',
  zinc: 'border-zinc-400/50 bg-zinc-100/10 text-zinc-100',
};

export default function TopBar({
  role,
  onRoleChange,
  workspace,
  onWorkspaceChange,
  prefs,
  onAccent,
  onDensity,
  onReset,
  resetting,
}: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-2.5">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded border border-accent/50 bg-accent/10 text-accent">
            <Lock size={14} aria-hidden />
          </span>
          <div className="leading-tight">
            <h1 className="font-mono text-sm font-semibold tracking-tight text-zinc-100">PledgeLock</h1>
            <p className="hidden text-[11px] text-zinc-500 sm:block">Collateral moves fast. Fraud shouldn’t.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Active role" className="flex gap-1">
            {ROLES.map((r) => {
              const active = r.id === role;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onRoleChange(r.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? ROLE_ACTIVE[r.tone] : 'border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'}`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
          <PreferencesPopover prefs={prefs} onAccent={onAccent} onDensity={onDensity} />
          <button
            type="button"
            onClick={onReset}
            disabled={resetting}
            className="btn h-8 border-zinc-800 text-zinc-300 hover:border-rose-500/50 hover:text-rose-300"
          >
            {resetting ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <RotateCcw size={13} aria-hidden />}
            Reset Demo
          </button>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-x-4 gap-y-1 px-4">
        <nav className="flex gap-1" aria-label="Workspaces">
          {WORKSPACES.map((w) => {
            const active = w.id === workspace;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onWorkspaceChange(w.id)}
                aria-current={active ? 'page' : undefined}
                className={`-mb-px border-b-2 px-3 py-2 text-xs font-medium transition-colors ${active ? 'border-accent text-zinc-100' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
              >
                <span className={`mr-1.5 font-mono ${active ? 'text-accent' : 'text-zinc-600'}`}>[{w.key}]</span>
                {w.label}
              </button>
            );
          })}
        </nav>
        <ul className="flex flex-wrap items-center gap-1.5 pb-2" aria-label="Integrity guarantees">
          {BADGES.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-1 rounded-sm border border-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400/90"
            >
              <Icon size={10} aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
