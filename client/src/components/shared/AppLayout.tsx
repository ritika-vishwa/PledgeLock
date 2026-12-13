import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  LogOut,
  Menu,
  RotateCcw,
  ShieldEllipsis,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { roleHomePath, useAuth } from '../../lib/auth';
import { cn } from '../../lib/design';
import { Button } from '../ui/button';
import { Modal } from '../ui/modal';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';

interface NavLinkItem {
  to: string;
  num: string;
  label: string;
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetModal, setResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  const rawLinks = user
    ? [
        ...(user.role === 'lender'
          ? [
              { to: '/dashboard', label: 'Portfolio' },
              { to: '/pledges/new', label: 'Pledge Terminal' },
              { to: '/receipts', label: 'Receipts' },
              { to: '/verify', label: 'Registry Check' },
              { to: '/docs', label: 'API Docs' },
              { to: '/settings', label: 'Policy Settings' },
            ]
          : []),
        ...(user.role === 'warehouse'
          ? [
              { to: '/warehouse', label: 'Warehouse Console' },
              { to: '/receipts', label: 'Godown Receipts' },
              { to: '/verify', label: 'Registry Check' },
              { to: '/docs', label: 'API Docs' },
              { to: '/settings', label: 'Key Settings' },
            ]
          : []),
        ...(user.role === 'auditor'
          ? [
              { to: '/audit', label: 'Audit Console' },
              { to: '/receipts', label: 'Receipts Audit' },
              { to: '/verify', label: 'Registry Check' },
              { to: '/docs', label: 'API Docs' },
              { to: '/settings', label: 'Governance Audit' },
            ]
          : []),
      ]
    : [
        { to: '/', label: 'Overview' },
        { to: '/verify', label: 'Public Verify' },
        { to: '/docs', label: 'API Docs' },
      ];

  const roleBadgeLabel =
    user?.role === 'lender'
      ? user.email.toLowerCase().includes('checker') || user.name.toLowerCase().includes('checker')
        ? 'LENDER · CHECKER'
        : 'LENDER · MAKER'
      : user?.role === 'warehouse'
        ? 'WAREHOUSE CUSTODIAN'
        : user?.role === 'auditor'
          ? 'AUDITOR · READ-ONLY'
          : '';

  const navLinks: NavLinkItem[] = rawLinks.map((item, idx) => ({
    ...item,
    num: String(idx + 1).padStart(2, '0'),
  }));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const t = e.target as HTMLElement | null;
      if (t && (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(t.tagName) || t.isContentEditable)) {
        return;
      }
      if (navLinks.length === 0) return;
      e.preventDefault();
      const idx = navLinks.findIndex(
        (l) => location.pathname === l.to || location.pathname.startsWith(l.to + '/'),
      );
      const next = navLinks[(idx + (e.shiftKey ? -1 : 1) + navLinks.length) % navLinks.length];
      navigate(next.to);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [location.pathname, navLinks, navigate]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await api.resetDemo();
      await queryClient.invalidateQueries();
      setResetModal(false);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col text-ink">
      {/* Row 1: Institutional Topbar */}
      <header className="flex h-16 items-center justify-between gap-4 border-b border-line bg-canvas/90 px-5 backdrop-blur-md lg:px-8">
        <div className="flex items-center gap-7">
          <Link to={user ? roleHomePath(user.role) : '/'} aria-label="PledgeLock home">
            <BrandLogo showSub />
          </Link>

          <div className="hidden items-center gap-4 font-mono text-[9px] tracking-[0.07em] text-subtle xl:flex">
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              SHA-256 LOCKED
            </span>
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              PARTIAL UNIQUE INDEX
            </span>
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              ZERO DOUBLE-PLEDGE
            </span>
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              AUDIT READY
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 md:gap-3.5">
          <ThemeToggle />

          <span className="hidden items-center gap-1.5 font-mono text-[9px] tracking-[0.07em] text-accent lg:flex">
            <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
            MONGODB REGISTRY
          </span>

          {user ? (
            <div className="hidden items-center gap-3 md:flex">
              <div className="flex h-[34px] items-center gap-2 border border-line bg-panel px-3">
                <span className="h-[7px] w-[7px] rounded-full bg-accent" />
                <span className="text-[11px] font-semibold text-ink">{user.name}</span>
                <span className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
                  {roleBadgeLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setResetModal(true)}
                className="inline-flex items-center gap-1.5 text-[11px] text-dim hover:text-ink"
                title="Reset demo database to initial seed"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo</span>
              </button>

              <Button variant="secondary" size="sm" onClick={() => void handleLogout()}>
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </div>
          ) : (
            <Link to="/login" className="hidden md:inline-flex">
              <Button size="sm">Open Demo</Button>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="border border-line p-2 text-dim hover:text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Row 2: Numbered Sub-Navigation Bar */}
      <nav
        aria-label="Workspace navigation"
        className="border-b border-line bg-subnav/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex h-[51px] w-[min(1380px,calc(100%-40px))] items-center justify-between lg:w-[min(1380px,calc(100%-96px))]">
          <div className="flex h-full items-stretch gap-6 overflow-x-auto sm:gap-8">
            {navLinks.map((link) => {
              const active =
                location.pathname === link.to ||
                (link.to !== '/' && location.pathname.startsWith(link.to + '/'));
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={cn(
                    'flex items-center gap-2 border-b text-xs font-semibold whitespace-nowrap transition-colors',
                    active
                      ? 'border-accent text-ink'
                      : 'border-transparent text-dim hover:text-ink',
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-[9px]',
                      active ? 'text-accent' : 'text-subtle',
                    )}
                  >
                    {link.num}
                  </span>
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="hidden items-center gap-2.5 font-mono text-[9px] tracking-[0.07em] text-subtle md:flex">
            <span className="mr-3 flex items-center gap-1.5 text-accent">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              ENGINE ONLINE
            </span>
            <span className="border border-line-strong px-1.5 py-0.5 text-dim">TAB</span>
            <span>to navigate</span>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="region"
          aria-label="Mobile account actions"
          className="border-b border-line bg-surface px-5 py-4 md:hidden"
        >
          {user && (
            <div className="mb-3 flex flex-col gap-2">
              <div className="font-mono text-[10px] text-dim">
                SIGNED IN AS <strong className="text-ink">{user.name}</strong> ({user.role})
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMobileOpen(false);
                    setResetModal(true);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleLogout();
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <main className="mx-auto w-[min(1380px,calc(100%-40px))] flex-1 py-10 lg:w-[min(1380px,calc(100%-96px))]">
        {children}
      </main>

      <footer className="mt-auto flex min-h-[65px] flex-col justify-between gap-4 border-t border-line bg-canvas/90 px-5 py-5 text-[10px] text-subtle sm:flex-row sm:items-center lg:px-12">
        <div className="flex items-center gap-3">
          <ShieldEllipsis className="h-4 w-4 text-dim" />
          <strong className="text-dim">PLEDGELOCK</strong>
          <span>© 2026 PledgeLock</span>
          <span className="hidden text-line-strong sm:inline">/</span>
          <span className="hidden sm:inline">
            Institutional infrastructure for collateral integrity.
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[8px] tracking-[0.06em]">
          <span className="flex items-center gap-1.5">
            <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
            ALL SYSTEMS OPERATIONAL
          </span>
          <span>HACKODISHA 6.0</span>
          <ArrowUpRight className="h-3 w-3 text-dim" />
        </div>
      </footer>

      <Modal
        open={resetModal}
        onClose={() => setResetModal(false)}
        title="Reset demo database?"
        description="This runs the idempotent seed script and restores all 42 warehouse receipts, 26 pledges, and 10 flag events."
      >
        <div className="mt-4 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setResetModal(false)}>
            Cancel
          </Button>
          <Button onClick={() => void handleResetDemo()} disabled={resetting}>
            {resetting ? 'Resetting…' : 'Confirm reset'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
