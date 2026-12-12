import { useEffect, useState } from 'react';
import { Download, FileCheck2 } from 'lucide-react';
import { api, toApiError } from '../../lib/api';
import type { ApiErrorShape, ProofPackBundle } from '../../types/api';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Modal } from '../ui/modal';
import { CodeBlock } from './CodeBlock';
import { ErrorBanner } from './ErrorBanner';

interface ProofPackModalProps {
  open: boolean;
  onClose: () => void;
  defaultReceiptNumber?: string;
}

export function ProofPackModal({
  open,
  onClose,
  defaultReceiptNumber = '',
}: ProofPackModalProps) {
  const [receiptInput, setReceiptInput] = useState(defaultReceiptNumber);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [exportedPack, setExportedPack] = useState<ProofPackBundle | null>(null);

  useEffect(() => {
    if (open) {
      setReceiptInput(defaultReceiptNumber);
      setError(null);
      setExportedPack(null);
    }
  }, [open, defaultReceiptNumber]);

  const triggerDownload = (bundle: ProofPackBundle, receiptNo: string) => {
    const filename = `proofpack-${receiptNo}.json`;
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    const target = receiptInput.trim();
    if (!target) {
      setError({ code: 'VALIDATION_ERROR', message: 'Enter a receipt number (e.g. WR-1042).' });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const bundle = await api.exportProofPack(target);
      const receiptNo = String(bundle.receipt.receiptNumber || target);
      setExportedPack(bundle);
      triggerDownload(bundle, receiptNo);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const receiptNo = exportedPack
    ? String(exportedPack.receipt.receiptNumber || receiptInput.trim())
    : receiptInput.trim() || 'WR-1042';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Generate Cryptographic Proof Pack"
      description="Bundle canonical receipt bytes, ed25519 signature, public key, and hash-linked custody chain into a self-verifying JSON file."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        <div>
          <label
            htmlFor="proofpack-receipt"
            className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.07em] text-dim"
          >
            Receipt Number or ID
          </label>
          <Input
            id="proofpack-receipt"
            value={receiptInput}
            onChange={(e) => setReceiptInput(e.target.value)}
            placeholder="WR-1042"
          />
        </div>

        {exportedPack && (
          <div className="space-y-3 border border-accent/30 bg-accent/[0.06] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                <FileCheck2 className="h-4 w-4" />
                <span>Downloaded proofpack-{receiptNo}.json</span>
              </div>
              <a
                href="/verify-proofpack.js"
                download="verify-proofpack.js"
                className="font-mono text-[10px] text-accent underline"
              >
                Download verify-proofpack.js
              </a>
            </div>

            <p className="text-[11px] text-dim">
              Verify this Proof Pack offline in any terminal without connecting to PledgeLock:
            </p>

            <CodeBlock
              language="shell"
              code={`node verify-proofpack.js proofpack-${receiptNo}.json`}
            />
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => void handleExport()} disabled={loading}>
            <Download className="h-4 w-4" />
            {loading ? 'Generating…' : exportedPack ? 'Download Again' : 'Generate & Download'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
