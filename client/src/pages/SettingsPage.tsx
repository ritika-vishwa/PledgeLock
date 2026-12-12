import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { AppLayout } from '../components/shared/AppLayout';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { HashDisplay } from '../components/shared/HashDisplay';
import { PageHeader } from '../components/shared/PageHeader';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { Skeleton } from '../components/ui/skeleton';
import { api, toApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/design';
import type { ApiErrorShape } from '../types/api';

export default function SettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [rotateOpen, setRotateOpen] = useState(false);
  const [fourEyesEnabled, setFourEyesEnabled] = useState(true);
  const [thresholdINR, setThresholdINR] = useState('2500000');
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const settingsQuery = useQuery({
    queryKey: ['settings', 'keys'],
    queryFn: () => api.getSettings(),
  });

  useEffect(() => {
    if (settingsQuery.data) {
      setFourEyesEnabled(settingsQuery.data.fourEyesEnabled);
      setThresholdINR(String(settingsQuery.data.fourEyesThresholdINR));
    }
  }, [settingsQuery.data]);

  const rotateMutation = useMutation({
    mutationFn: () => api.rotateKeys(),
    onSuccess: async () => {
      setRotateOpen(false);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['settings', 'keys'] });
    },
    onError: (err) => setError(toApiError(err)),
  });

  const fourEyesMutation = useMutation({
    mutationFn: () =>
      api.updateFourEyes({
        fourEyesEnabled,
        fourEyesThresholdINR: Number(thresholdINR),
      }),
    onSuccess: async () => {
      setError(null);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
      await queryClient.invalidateQueries({ queryKey: ['settings', 'keys'] });
    },
    onError: (err) => setError(toApiError(err)),
  });

  const handleSavePolicy = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(Number(thresholdINR)) || Number(thresholdINR) < 0) {
      setError({ code: 'VALIDATION_ERROR', message: 'Threshold must be a non-negative INR value.' });
      return;
    }
    fourEyesMutation.mutate();
  };

  const isWarehouse = user?.role === 'warehouse';
  const isLender = user?.role === 'lender';

  return (
    <AppLayout>
      <PageHeader
        eyebrow={
          isWarehouse
            ? 'WAREHOUSE / KEY MANAGEMENT'
            : isLender
              ? 'LENDER / CREDIT POLICY'
              : 'AUDITOR / READ-ONLY GOVERNANCE'
        }
        title={
          isWarehouse
            ? 'Signing Key & Custody Governance'
            : isLender
              ? '4-Eyes Credit Policy & Public Keys'
              : 'Key & 4-Eyes Policy Audit'
        }
        description={
          isWarehouse
            ? 'Manage warehouse ed25519 signing keys used on canonical receipt issuance and inspect active credit policy.'
            : isLender
              ? 'Configure dual-control 4-eyes approval thresholds and verify the active warehouse ed25519 public key.'
              : 'Read-only inspection of warehouse signing key provenance and institutional 4-eyes credit policy.'
        }
      />

      {error && (
        <div className="mb-6">
          <ErrorBanner error={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {settingsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : settingsQuery.data ? (
        <div className="space-y-4">
          <Card>
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Signing keys</h2>
                  <p className="text-xs text-dim">
                    Warehouse ed25519 public key used to sign canonical e-NWR bytes
                  </p>
                </div>
              </div>
              {isWarehouse ? (
                <Button variant="danger" size="sm" onClick={() => setRotateOpen(true)}>
                  Rotate key
                </Button>
              ) : (
                <span className="border border-line-strong bg-panel px-2.5 py-1 font-mono text-[9px] font-semibold tracking-[0.06em] text-subtle uppercase">
                  WAREHOUSE ONLY · READ-ONLY
                </span>
              )}
            </div>

            <CardContent className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="font-mono text-[9px] text-subtle uppercase">
                    Active Key ID
                  </div>
                  <div className="mt-1 font-mono text-xs text-ink">
                    {settingsQuery.data.activeKeyId}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[9px] text-subtle uppercase">
                    Last Rotation Date
                  </div>
                  <div className="mt-1 font-mono text-xs text-ink">
                    {formatDateTime(settingsQuery.data.rotatedAt)}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 font-mono text-[9px] text-subtle uppercase">
                  Key Fingerprint (SHA-256)
                </div>
                <HashDisplay hash={settingsQuery.data.keyFingerprint} truncate={false} />
              </div>

              <div>
                <div className="mb-1.5 font-mono text-[9px] text-subtle uppercase">
                  ed25519 Public Key (SPKI Base64)
                </div>
                <HashDisplay hash={settingsQuery.data.publicKeyBase64} truncate={false} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-ink">4-eyes configuration</h2>
                  <p className="text-xs text-dim">
                    Dual-control maker/checker policy for high-value collateral pledges
                  </p>
                </div>
              </div>
              {!isLender && (
                <span className="border border-line-strong bg-panel px-2.5 py-1 font-mono text-[9px] font-semibold tracking-[0.06em] text-subtle uppercase">
                  LENDER POLICY · READ-ONLY
                </span>
              )}
            </div>

            <CardContent className="p-5">
              <form onSubmit={handleSavePolicy} className="space-y-4">
                <label className="flex items-center justify-between gap-4 border border-line bg-code p-4">
                  <div>
                    <div className="text-xs font-semibold text-ink">
                      Require a second approver for pledges above threshold
                    </div>
                    <div className="mt-0.5 text-[11px] text-dim">
                      Blocks the maker from verifying their own pledge request in Step 3
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={fourEyesEnabled}
                    disabled={!isLender}
                    onChange={(e) => setFourEyesEnabled(e.target.checked)}
                    className="h-4 w-4 accent-accent disabled:opacity-60"
                  />
                </label>

                <div className="max-w-sm">
                  <label
                    htmlFor="four-eyes-threshold"
                    className="mb-1.5 block font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                  >
                    Threshold Amount (INR)
                  </label>
                  <Input
                    id="four-eyes-threshold"
                    type="number"
                    min={0}
                    value={thresholdINR}
                    disabled={!isLender}
                    onChange={(e) => setThresholdINR(e.target.value)}
                    className="font-mono disabled:opacity-60"
                  />
                </div>

                {isLender ? (
                  <div className="flex items-center gap-4">
                    <Button type="submit" disabled={fourEyesMutation.isPending}>
                      {fourEyesMutation.isPending ? 'Saving…' : 'Save 4-eyes policy'}
                    </Button>
                    {savedNotice && (
                      <span className="flex items-center gap-1.5 font-mono text-[11px] text-accent">
                        <CheckCircle2 className="h-4 w-4" />
                        Policy updated
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="font-mono text-[10px] text-subtle">
                    Managed by Lender Credit Policy (read-only view for {user?.role ?? 'observer'}).
                  </p>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Modal
        open={rotateOpen}
        onClose={() => setRotateOpen(false)}
        title="Rotate warehouse ed25519 signing key?"
        description="Rotating the active keypair generates a new ed25519 key for future receipts. Receipts issued prior to rotation retain their embedded publicKey, while external verifiers expecting the latest key will fail verification against past receipts."
      >
        <div className="mt-4 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setRotateOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={rotateMutation.isPending}
            onClick={() => rotateMutation.mutate()}
          >
            {rotateMutation.isPending ? 'Rotating…' : 'Confirm Key Rotation'}
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
}
