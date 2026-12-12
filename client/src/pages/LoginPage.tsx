import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/shared/BrandLogo';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { ThemeToggle } from '../components/shared/ThemeToggle';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toApiError } from '../lib/api';
import { roleHomePath, useAuth } from '../lib/auth';
import { cn } from '../lib/design';
import type { ApiErrorShape, UserRole } from '../types/api';

const ROLE_OPTIONS: Array<{
  role: UserRole;
  num: string;
  title: string;
  orgHint: string;
  email: string;
  desc: string;
  icon: typeof Landmark;
}> = [
  {
    role: 'lender',
    num: '01 / LENDER',
    title: 'Lender',
    orgHint: 'State Bank of India',
    email: 'lender@demo.com',
    desc: 'Request collateral pledges, run 4-eyes checks, and manage active liens.',
    icon: Landmark,
  },
  {
    role: 'warehouse',
    num: '02 / WAREHOUSE',
    title: 'Warehouse',
    orgHint: 'WDRA Central Warehousing',
    email: 'warehouse@demo.com',
    desc: 'Issue ed25519-signed e-NWRs, confirm custody, and rotate keys.',
    icon: Building2,
  },
  {
    role: 'auditor',
    num: '03 / AUDITOR',
    title: 'Auditor',
    orgHint: 'WDRA Regulatory Audit',
    email: 'auditor@demo.com',
    desc: 'Inspect custody chain health, audit fraud flags, and export Proof Packs.',
    icon: Eye,
  },
];

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [signupRole, setSignupRole] = useState<UserRole>('lender');

  const [loadingTag, setLoadingTag] = useState<string | null>(null);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const resolveRedirect = (role: UserRole) => {
    if (fromPath && fromPath !== '/login') {
      if (fromPath.startsWith('/warehouse') && role !== 'warehouse') return roleHomePath(role);
      if (fromPath.startsWith('/audit') && role !== 'auditor') return roleHomePath(role);
      if (fromPath.startsWith('/dashboard') && role !== 'lender') return roleHomePath(role);
      return fromPath;
    }
    return roleHomePath(role);
  };

  const performLogin = async (loginEmail: string, loginPass: string, tag: string) => {
    setLoadingTag(tag);
    setError(null);
    try {
      const user = await login(loginEmail, loginPass);
      navigate(resolveRedirect(user.role), { replace: true });
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoadingTag(null);
    }
  };

  const handleSignInSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError({ code: 'VALIDATION_ERROR', message: 'Email and password are required.' });
      return;
    }
    void performLogin(email.trim(), password, 'signin');
  };

  const handleSignUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !orgName.trim() || !email.trim() || !password) {
      setError({
        code: 'VALIDATION_ERROR',
        message: 'Name, organization, email, and password are required.',
      });
      return;
    }
    if (password.length < 6) {
      setError({
        code: 'VALIDATION_ERROR',
        message: 'Password must be at least 6 characters.',
      });
      return;
    }

    setLoadingTag('signup');
    setError(null);
    try {
      const user = await register({
        name: name.trim(),
        orgName: orgName.trim(),
        email: email.trim(),
        password,
        role: signupRole,
      });
      navigate(resolveRedirect(user.role), { replace: true });
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoadingTag(null);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col text-ink">
      {/* Institutional Header */}
      <header className="border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-5 lg:px-8">
          <Link to="/" aria-label="PledgeLock home">
            <BrandLogo showSub />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/"
              className="border border-line-strong bg-panel px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-ink hover:border-accent"
            >
              ← OVERVIEW
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-[min(1200px,calc(100%-32px))] flex-1 items-center py-10">
        <div className="relative grid w-full grid-cols-1 border border-line-strong bg-surface/95 shadow-2xl backdrop-blur-sm lg:grid-cols-12">
          <div className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t border-l border-accent" />
          <div className="pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-r border-b border-accent" />

          {/* Left Column: Credentials Sign In / Create Account */}
          <section className="border-b border-line p-6 sm:p-8 lg:col-span-6 lg:border-r lg:border-b-0">
            <div className="mb-6">
              <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                <LockKeyhole className="h-3.5 w-3.5" />
                INSTITUTIONAL AUTHENTICATION
              </div>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {authTab === 'signin' ? 'Sign in to workspace' : 'Create an account'}
                <span className="text-accent">.</span>
              </h1>
              <p className="mt-1.5 text-xs text-dim">
                {authTab === 'signin'
                  ? 'Authenticate with your institutional credentials or use 1-click demo access.'
                  : 'Register a Lender, Warehouse, or Auditor account protected by bcrypt + JWT.'}
              </p>
            </div>

            {error && (
              <div className="mb-5">
                <ErrorBanner error={error} onDismiss={() => setError(null)} />
              </div>
            )}

            {/* Sign In / Create Account Switcher */}
            <div className="mb-6 grid grid-cols-2 border border-line bg-code p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signin');
                  setError(null);
                }}
                className={cn(
                  'py-2.5 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors cursor-pointer',
                  authTab === 'signin'
                    ? 'bg-accent text-accent-contrast'
                    : 'text-dim hover:text-ink',
                )}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup');
                  setError(null);
                }}
                className={cn(
                  'py-2.5 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors cursor-pointer',
                  authTab === 'signup'
                    ? 'bg-accent text-accent-contrast'
                    : 'text-dim hover:text-ink',
                )}
              >
                Sign Up
              </button>
            </div>

            {authTab === 'signin' ? (
              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase"
                  >
                    Work Email
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="lender@demo.com"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-2.5 right-2.5 p-1 text-subtle hover:text-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="mt-2 w-full justify-between"
                  disabled={loadingTag !== null}
                >
                  <span>{loadingTag === 'signin' ? 'Authenticating…' : 'Sign in to console'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <div className="flex items-center justify-between border-t border-line pt-4">
                  <span className="font-mono text-[9px] text-subtle">
                    TESTING 4-EYES CHECKER?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('checker@demo.com');
                      setPassword('demo1234');
                    }}
                    className="font-mono text-[10px] font-semibold text-accent hover:underline"
                  >
                    Fill checker@demo.com →
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={(e) => void handleSignUpSubmit(e)} className="space-y-4">
                <div>
                  <div className="mb-1.5 font-mono text-[9px] tracking-[0.08em] text-dim uppercase">
                    Select Institutional Role
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const selected = signupRole === opt.role;
                      return (
                        <button
                          key={opt.role}
                          type="button"
                          onClick={() => setSignupRole(opt.role)}
                          className={cn(
                            'flex flex-col items-start gap-1.5 border p-3 text-left transition-colors cursor-pointer',
                            selected
                              ? 'border-accent bg-accent/[0.10] text-ink'
                              : 'border-line bg-code text-dim hover:border-line-strong hover:text-ink',
                          )}
                        >
                          <Icon
                            className={cn(
                              'h-4 w-4',
                              selected ? 'text-accent' : 'text-subtle',
                            )}
                          />
                          <span className="font-mono text-[10px] font-semibold uppercase">
                            {opt.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="mb-1.5 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase"
                    >
                      Full Name
                    </label>
                    <Input
                      id="reg-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ananya Sharma"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-org"
                      className="mb-1.5 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase"
                    >
                      Organization
                    </label>
                    <Input
                      id="reg-org"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="HDFC Bank Agri"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase"
                  >
                    Work Email
                  </label>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ananya@hdfc.com"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1.5 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase"
                  >
                    Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <Input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-2.5 right-2.5 p-1 text-subtle hover:text-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="mt-2 w-full justify-between"
                  disabled={loadingTag !== null}
                >
                  <span>
                    {loadingTag === 'signup' ? 'Creating account…' : 'Create account & enter'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            )}
          </section>

          {/* Right Column: 1-Click Instant Demo Access */}
          <section className="bg-code/80 p-6 sm:p-8 lg:col-span-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  1-CLICK DEMO ACCESS
                </div>
                <h2 className="mt-2 text-lg font-semibold text-ink">
                  Explore by institutional role
                </h2>
              </div>
              <span className="border border-accent/25 bg-accent/[0.08] px-2 py-1 font-mono text-[9px] font-semibold text-accent">
                PASSWORD: demo1234
              </span>
            </div>

            <div className="space-y-3">
              {ROLE_OPTIONS.map((card) => {
                const Icon = card.icon;
                const busy = loadingTag === card.role;
                return (
                  <div
                    key={card.role}
                    className="flex flex-col justify-between gap-4 border border-line bg-surface p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-ink">{card.title}</span>
                          <span className="font-mono text-[9px] text-subtle">{card.num}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-dim">{card.desc}</p>
                        <div className="mt-1.5 font-mono text-[10px] text-subtle">
                          {card.email} · {card.orgHint}
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="secondary"
                      className="shrink-0"
                      disabled={loadingTag !== null}
                      onClick={() => void performLogin(card.email, 'demo1234', card.role)}
                    >
                      {busy ? 'Entering…' : 'Enter'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}

              {/* Dedicated 2nd Lender (4-Eyes Checker) 1-Click Card */}
              <div className="flex flex-col justify-between gap-3 border border-accent/25 bg-accent/[0.05] p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-accent/30 bg-accent/10 text-accent">
                    <UserCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-ink">
                      2nd Lender (4-Eyes Checker)
                    </div>
                    <div className="font-mono text-[10px] text-dim">
                      checker@demo.com · Approves Step 3 verification
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={loadingTag !== null}
                  onClick={() => void performLogin('checker@demo.com', 'demo1234', 'checker')}
                >
                  {loadingTag === 'checker' ? 'Entering…' : 'Enter as Checker'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
