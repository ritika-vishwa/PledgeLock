# PledgeLock

> Real-time double-pledge and tamper detection for warehouse receipts — enforced by a MongoDB partial unique index and ed25519 cryptography, not paperwork.

PledgeLock is a warehouse-receipt collateral pledge registry that blocks two fraud vectors:
1. **Double-pledge:** Pledging the same warehouse receipt to two lenders simultaneously — enforced at the MongoDB storage engine level via a partial unique index on `receiptFingerprint` where `status` is in-flight or active (`["requested", "custody_confirmed", "verified", "active"]`).
2. **Tampering:** Altering receipt fields after issuance — enforced by recomputing the canonical SHA-256 fingerprint and verifying the warehouse `ed25519` signature before any pledge commits.

**[Explore Full Architecture Diagrams -> ARCHITECTURE.md](./ARCHITECTURE.md)**

---

## Sponsors & Infrastructure Integrations (4 Platforms)

| Sponsor / Platform | Role in PledgeLock | Where Integrated | How to Verify Live |
| :--- | :--- | :--- | :--- |
| **MongoDB Atlas** | Engine-level single-lien enforcement via partial unique index (`E11000`) | [`server/src/models/Pledge.ts`](./server/src/models/Pledge.ts) · [`pledgeRoutes.ts`](./server/src/routes/pledgeRoutes.ts) | Pledge an already-pledged receipt (e.g., `WR-1042`) on `/pledges/new` to trigger `409 DOUBLE_PLEDGE_DETECTED` |
| **Featherless AI** | Serverless `Qwen/Qwen2.5-7B-Instruct` LLM compliance briefs for fraud alerts | [`POST /api/receipts/incident-brief`](./server/src/routes/pledgeRoutes.ts#L648) · [`AuditorConsolePage.tsx`](./client/src/pages/AuditorConsolePage.tsx) · [`ErrorBanner.tsx`](./client/src/components/shared/ErrorBanner.tsx) | Open `/audit` → click **Inspect Payload** on any flag → **Generate WDRA Incident Brief** (requires `FEATHERLESS_API_KEY` on server) |
| **Adaption AI** | 36-receipt pan-India agri-warehouse fraud dataset & analytics benchmarks | [`server/src/data/receipts.json`](./server/src/data/receipts.json) · [`seed.ts`](./server/src/seed.ts) | Explore `WR-2026-0001`–`0036` on `/receipts` and the 6 benchmark charts on `/audit` |
| **ArgosX** | Live deployment audit for security headers, WCAG AA contrast, landmarks & SEO | [`client/vercel.json`](./client/vercel.json) · [`index.ts`](./server/src/index.ts) · [`SponsorStackSection.tsx`](./client/src/components/landing/SponsorStackSection.tsx) | See the ArgosX scan placeholder on `/#sponsors` *(deployed scan screenshot/video slot)* |

---

## Core Enforcement Flow (`E11000` + SHA-256)

```mermaid
sequenceDiagram
    autonumber
    actor Lender as Lender (UI)
    participant UI as PledgeWorkflowPage / api.createPledge
    participant Auth as requireAuth + requireRole('lender')
    participant Route as POST /api/pledges (pledgeRoutes.ts)
    participant Crypto as crypto.ts (SHA-256 + Ed25519)
    participant PledgeDB as MongoDB Pledge Collection<br/>(Partial Unique Index E11000)
    participant FlagDB as FlagEvent Collection
    participant Ledger as appendCustodyEvent() -> CustodyEvent + Receipt Head

    Lender->>UI: Submit pledge form (receiptId, amountINR, optional submittedFields)
    UI->>Auth: POST /api/pledges (JWT Bearer / httpOnly cookie)
    Auth->>Route: Authenticated lender request
    Route->>Route: findReceiptByIdOrNumber(receiptRef) + load SystemSettings

    rect rgba(244, 63, 94, 0.12)
        Note over Route,Crypto: Gate 1 — Tamper & Signature Verification
        Route->>Crypto: buildCanonicalReceipt() + computeReceiptFingerprint()<br/>+ verifySignatureEd25519()
        alt actualFingerprint != receiptFingerprint OR !signatureValid
            par Log Flag & Custody Block
                Route->>FlagDB: FlagEvent.create(type: 'RECEIPT_HASH_MISMATCH')
                Route->>Ledger: appendCustodyEvent(eventType: 'TAMPER_DETECTED')
                Ledger->>Ledger: computeEventHash(sequence, prevHash, payload) -> CustodyEvent.create() + update currentHeadHash
            end
            Route-->>UI: 409 RECEIPT_HASH_MISMATCH (expected vs actual fingerprint)
            UI-->>Lender: Render ErrorBanner + Generate WDRA Incident Brief
        end
    end

    Note over Route: Gate 2 — LTV Policy Check (ltvPercent <= maxLtvPercent)
    alt ltvPercent > maxLtvPercent
        Route->>FlagDB: FlagEvent.create(type: 'LTV_POLICY_BREACH')
        Route-->>UI: 409 LTV_POLICY_BREACH
    end

    rect rgba(16, 185, 129, 0.12)
        Note over Route,PledgeDB: Gate 3 — MongoDB Partial Unique Index (receiptFingerprint where status in ['requested','custody_confirmed','verified','active'])
        Route->>PledgeDB: Pledge.create(status: 'requested', receiptFingerprint, ...)
        alt MongoDB throws E11000 (Duplicate Key on In-Flight/Active Index)
            PledgeDB-->>Route: err.code === 11000
            Route->>PledgeDB: Pledge.findOne(receiptFingerprint, status in IN_FLIGHT_PLEDGE_STATUSES)
            par Log Flag & Custody Interlock
                Route->>FlagDB: FlagEvent.create(type: 'DOUBLE_PLEDGE_ATTEMPT')
                Route->>Ledger: appendCustodyEvent(eventType: 'DOUBLE_PLEDGE_BLOCKED')
                Ledger->>Ledger: computeEventHash(sequence, prevHash, payload) -> CustodyEvent.create() + update currentHeadHash
            end
            Route-->>UI: 409 DOUBLE_PLEDGE_DETECTED (MONGODB_PARTIAL_UNIQUE_INDEX E11000 + prior lender)
            UI-->>Lender: Render ErrorBanner + Generate WDRA Incident Brief
        else Index Slot Free (Write Committed)
            PledgeDB-->>Route: Created Pledge (_id, status: 'requested')
            Route->>Ledger: Update WarehouseReceipt.status = 'in_flight'<br/>+ appendCustodyEvent(eventType: 'PLEDGE_REQUESTED')
            Ledger->>Ledger: computeEventHash(sequence, prevHash, payload) -> CustodyEvent.create() + update currentHeadHash
            Route-->>UI: 201 Created { pledge, event }
            UI-->>Lender: Navigate to /pledges/:id (4-Eyes Workflow Stepper)
        end
    end
```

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
# Seed 4 users, 42 receipts (6 core + 36 Indian agri dataset), 26 pledges, 10 flag events, and ed25519 keypair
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

## Dataset & Fraud Simulation Benchmarks

PledgeLock seeds a 36-receipt synthetic Indian agricultural warehouse fraud dataset (`WR-2026-0001` through `WR-2026-0036` in [`server/src/data/receipts.json`](./server/src/data/receipts.json)) generated with Adaption AI across 7 states (`Punjab`, `Haryana`, `Madhya Pradesh`, `Jharkhand`, `Odisha`, `Maharashtra`, `Uttar Pradesh`) and 8 commodities (`12 CLEAN_PLEDGE`, `10 DOUBLE_PLEDGE_ATTACK`, `8 QUANTITY_TAMPER_ATTACK`, `6 RELEASE_AND_REPLEDGE`):

| Fraud Exposure & Scenario Distribution | Tampered Quantity Deltas & Bank Risk |
| :---: | :---: |
| ![Requested loan exposure by test scenario](./docs/charts/Requested%20loan%20exposure%20by%20test%20scenario.png) | ![Original and altered quantities in tampered warehouse receipts](./docs/charts/Original%20and%20altered%20quantities%20in%20tampered%20warehouse%20receipts.jpeg) |
| ![Requested loan value in attack scenarios by lender](./docs/charts/Requested%20loan%20value%20in%20attack%20scenarios%20by%20lender.png) | ![Requested loan amounts by receipt group](./docs/charts/Requested%20loan%20amounts%20by%20receipt%20group.png) |
| ![Commodity shares of stored agricultural stocks by state](./docs/charts/Commodity%20shares%20of%20stored%20agricultural%20stocks%20by%20state.png) | ![Declared value per metric tonne by commodity](./docs/charts/Declared%20value%20per%20metric%20tonne%20by%20commodity.png) |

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
