import { useEffect, useState } from "react";
import { AlertTriangle, Check, Lock, X } from "lucide-react";

interface RegistryModalProps {
  open: boolean;
  onClose: () => void;
}

interface PledgeRecord {
  receiptId: string;
  commodity: string;
  lender: string;
  sha256: string;
  timestamp: string;
}

async function computeSha256(input: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(buffer))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  return "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
}

export function RegistryModal({ open, onClose }: RegistryModalProps) {
  const [receiptId, setReceiptId] = useState("WR-2026-8841-GRN");
  const [commodity, setCommodity] = useState("HRW WHEAT · 12,400 MT");
  const [lender, setLender] = useState("BANK_ALPHA_NA");
  const [digest, setDigest] = useState("");
  const [locks, setLocks] = useState<Record<string, PledgeRecord>>({
    "WR-2026-8841-GRN": {
      receiptId: "WR-2026-8841-GRN",
      commodity: "HRW WHEAT · 12,400 MT",
      lender: "BANK_ALPHA_NA",
      sha256:
        "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
      timestamp: "2026-12-12T08:14:00Z",
    },
  });
  const [statusMessage, setStatusMessage] = useState<{
    kind: "ok" | "conflict";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const payload = JSON.stringify({ receiptId, commodity });
    computeSha256(payload).then((hash) => {
      if (active) setDigest(hash);
    });
    return () => {
      active = false;
    };
  }, [receiptId, commodity]);

  if (!open) return null;

  const attemptPledgeLock = () => {
    const normalizedId = receiptId.trim().toUpperCase();
    if (!normalizedId) return;

    const existing = locks[normalizedId];
    if (existing) {
      setStatusMessage({
        kind: "conflict",
        text: `HTTP 409 CONFLICT · ${normalizedId} already locked by ${existing.lender} (partial unique index violation).`,
      });
      return;
    }

    const record: PledgeRecord = {
      receiptId: normalizedId,
      commodity,
      lender: lender.trim().toUpperCase() || "LENDER_UNSPECIFIED",
      sha256: digest,
      timestamp: new Date().toISOString(),
    };

    setLocks((prev) => ({ ...prev, [normalizedId]: record }));
    setStatusMessage({
      kind: "ok",
      text: `HTTP 201 LOCKED · ${normalizedId} sealed to ${record.lender} with SHA-256 fingerprint.`,
    });
  };

  const releaseLock = (id: string) => {
    setLocks((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setStatusMessage({
      kind: "ok",
      text: `HTTP 200 RELEASED · Partial unique index slot cleared for ${id}.`,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PledgeLock Live Registry Sandbox"
      className="fixed inset-0 z-50 bg-[#0B0B0D]/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl border border-white/15 bg-[#111114]">
        <div className="px-6 py-4 border-b border-white/10 bg-[#0E0E11] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#E11D48]" strokeWidth={1.5} />
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-white">
              LIVE REGISTRY SANDBOX
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-zinc-400 hover:text-white p-1 border border-white/10 hover:border-white/25 transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                RECEIPT ID
              </span>
              <input
                type="text"
                value={receiptId}
                onChange={(e) => setReceiptId(e.target.value)}
                className="w-full border border-white/15 bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-white focus:outline-none focus:border-white/40"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                COMMODITY LOT
              </span>
              <input
                type="text"
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                className="w-full border border-white/15 bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-white focus:outline-none focus:border-white/40"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                LENDER ID
              </span>
              <input
                type="text"
                value={lender}
                onChange={(e) => setLender(e.target.value)}
                className="w-full border border-white/15 bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-white focus:outline-none focus:border-white/40"
              />
            </label>
          </div>

          <div className="border border-white/10 bg-[#0B0B0D] p-3 font-mono text-[11px] text-zinc-400 break-all">
            <span className="text-zinc-500">LIVE SHA-256: </span>
            <span className="text-zinc-200">{digest}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={attemptPledgeLock}
              className="bg-[#E11D48] hover:bg-[#BE123C] text-white font-mono text-xs uppercase tracking-[0.14em] px-5 py-2.5 rounded-sm transition-colors"
            >
              Acquire Pledge Lock
            </button>
            <span className="font-mono text-[11px] text-zinc-500">
              Try locking an existing ID to trigger 409 Conflict
            </span>
          </div>

          {statusMessage && (
            <div
              className={`border p-3.5 font-mono text-xs flex items-start gap-2.5 ${
                statusMessage.kind === "conflict"
                  ? "border-[#E11D48]/60 bg-[#180A0E] text-[#E11D48]"
                  : "border-white/20 bg-[#0B0B0D] text-white"
              }`}
            >
              {statusMessage.kind === "conflict" ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              ) : (
                <Check className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
              ACTIVE PARTIAL UNIQUE INDEX ENTRIES ({Object.keys(locks).length})
            </div>
            <div className="border border-white/10 divide-y divide-white/10 max-h-44 overflow-y-auto">
              {Object.values(locks).length === 0 ? (
                <div className="p-3 font-mono text-xs text-zinc-500">
                  No active pledges locked.
                </div>
              ) : (
                Object.values(locks).map((item) => (
                  <div
                    key={item.receiptId}
                    className="px-3.5 py-2.5 bg-[#0B0B0D] flex items-center justify-between gap-3 font-mono text-xs"
                  >
                    <div>
                      <span className="text-white">{item.receiptId}</span>
                      <span className="text-zinc-500 ml-2">→ {item.lender}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => releaseLock(item.receiptId)}
                      className="text-[11px] text-zinc-400 hover:text-white border border-white/15 px-2 py-0.5 transition-colors"
                    >
                      Release
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
