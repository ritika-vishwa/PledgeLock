# PledgeLock

> Real-time double-pledge and tamper detection for warehouse receipts — enforced by a MongoDB partial unique index and ed25519 cryptography, not paperwork.

PledgeLock is a warehouse-receipt collateral pledge registry that blocks two fraud vectors:
1. **Double-pledge:** Pledging the same warehouse receipt to two lenders simultaneously — enforced at the MongoDB storage engine level via a partial unique index on `receiptFingerprint` where `status` is in-flight or active (`["requested", "custody_confirmed", "verified", "active"]`).
2. **Tampering:** Altering receipt fields after issuance — enforced by recomputing the canonical SHA-256 fingerprint and verifying the warehouse `ed25519` signature before any pledge commits.

---

## Tech Stack
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, TanStack Query, React Router, Recharts, Lucide Icons
- **Backend:** Node.js, Express, TypeScript, Mongoose, JWT (`httpOnly` cookies), bcrypt, Node `node:crypto` (`ed25519` + `sha256`)
- **Package Manager:** `npm`

---

## Seeded Demo Accounts
Password for all demo accounts: `demo1234`

| Role | Email | Landing Route | Capabilities |
| :--- | :--- | :--- | :--- |
| `lender` (Maker) | `lender@demo.com` | `/dashboard` | Request pledges, manage portfolio, release active liens |
| `lender` (Checker) | `checker@demo.com` | `/dashboard` | 4-eyes second-lender verification (`Step 3`) & disbursement |
| `warehouse` | `warehouse@demo.com` | `/warehouse` | Issue ed25519-signed e-NWRs, confirm physical custody, rotate keys |
| `auditor` | `auditor@demo.com` | `/audit` | Inspect chain health, filter fraud flags, export Proof Packs |

You can also register new accounts from the **Create Account** tab on `/login` (`POST /api/auth/register`).

---

## Local Setup

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Backend (`server/.env`)
```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/pledgelock
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Seed & Run
```bash
# Seed 4 users, 6 receipts, 4 pledges, 2 flag events, and ed25519 keypair
cd server && npm run seed

# Start backend (:5000) and frontend (:5173) in separate terminals
cd server && npm run dev
cd client && npm run dev
```

### 4. Build All Workspaces
```bash
# From repo root:
npm run build
```

---

## Offline Proof Pack Verification (CLI)
From any Receipt Detail page (`/receipts/:id`) or the Auditor Console (`/audit`), export a self-verifying `proofpack-<receiptNo>.json` bundle and verify it offline with zero external dependencies:

```bash
node client/public/verify-proofpack.js proofpack-WR-1042.json
```

It independently recomputes the canonical SHA-256 fingerprint, verifies the `ed25519` signature against the embedded SPKI public key, and validates every hash link in `custody_chain` from genesis.

---

## Routes
- **Public:** `/` (Landing), `/login` (Role cards + Sign In / Sign Up), `/verify` (Public registry check, rate-limited 10 req/min/IP), `/docs` (API portal)
- **Authenticated:** `/dashboard`, `/receipts`, `/receipts/:id`, `/pledges/new`, `/pledges/:id`, `/warehouse`, `/audit`, `/settings`

---

## Architecture & Flow Diagrams
See [ARCHITECTURE.md](./ARCHITECTURE.md) for Mermaid diagrams covering:
- Full-stack module topology (`client/src` & `server/src`)
- Pledge submission, SHA-256 tamper gate, and MongoDB `E11000` double-pledge enforcement sequence
- 4-eyes pledge lifecycle state machine (`transitionPledge` & `releasePledge`)
- Cryptographic Proof Pack export and offline CLI verification (`exportProofPack` → `verify-proofpack.js`)
