# PledgeLock Architecture

> Architectural diagrams traced from the indexed codebase (`ritika-vishwa/PledgeLock` @ commit `ccfa327`) via Graphify.

---

## 1. Full-Stack System Architecture (`client/src` & `server/src`)

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (client/src)"]
        Main["main.tsx -> App.tsx<br/>ThemeProvider · QueryClientProvider · AuthProvider"]

        subgraph Public["Public Routes"]
            Landing["LandingPage.tsx (/)"]
            Login["LoginPage.tsx (/login)"]
            Verify["VerifyPortalPage.tsx (/verify)"]
            Docs["DocsPage.tsx (/docs)"]
        end

        subgraph Guarded["RoleGuard Protected Routes"]
            Dash["DashboardPage.tsx (lender)"]
            Receipts["ReceiptsListPage & ReceiptDetailPage"]
            Workflow["PledgeWorkflowPage.tsx (/pledges/new, /:id)"]
            Warehouse["WarehouseConsolePage.tsx (warehouse)"]
            Audit["AuditorConsolePage.tsx (auditor)"]
            Settings["SettingsPage.tsx (/settings)"]
        end

        SharedUI["ErrorBanner · ProofPackModal · CodeBlock"]
        ApiClient["lib/api.ts<br/>Axios http + JWT Bearer/Cookie"]
        OfflineCLI["public/verify-proofpack.js<br/>Offline Node SHA-256 + Ed25519 CLI"]

        Main --> Public
        Main --> Guarded
        Workflow --> SharedUI
        Audit --> SharedUI
        Receipts --> SharedUI
        Public --> ApiClient
        Guarded --> ApiClient
        SharedUI --> ApiClient
        SharedUI -. "Downloads JSON + script" .-> OfflineCLI
    end

    subgraph Server["Express API Server (server/src)"]
        Boot["index.ts<br/>CORS · JSON · connectDB() · syncIndexes() · seedIfEmpty()"]

        subgraph MW["Middleware"]
            AuthMW["middleware/auth.ts<br/>requireAuth · requireRole · sendError"]
            RateMW["middleware/rateLimit.ts<br/>createRateLimiter (10 req/min)"]
        end

        subgraph Routes["REST Routers (/api)"]
            AuthR["authRoutes.ts<br/>login · register · logout · me · demo-users"]
            ReceiptR["receiptRoutes.ts<br/>list · issue · detail · timeline · verify"]
            PledgeR["pledgeRoutes.ts<br/>list · get · create · transition · release · incident-brief"]
            AuditR["auditAndPublicRoutes.ts<br/>flags · chain-health · proofpack · registry/check · settings · reset"]
        end

        subgraph Domain["Services & Cryptography"]
            LedgerSvc["services/custodyLedger.ts<br/>appendCustodyEvent · findReceiptByIdOrNumber"]
            CryptoUtil["utils/crypto.ts<br/>SHA-256 Canonical · Ed25519 Sign/Verify · Chain Verify"]
            SeedSvc["seed.ts<br/>seedDatabase · seedIfEmpty"]
        end

        Boot --> MW
        Boot --> Routes
        Routes --> MW
        ReceiptR --> LedgerSvc
        PledgeR --> LedgerSvc
        AuditR --> LedgerSvc
        ReceiptR --> CryptoUtil
        PledgeR --> CryptoUtil
        AuditR --> CryptoUtil
        LedgerSvc --> CryptoUtil
        AuditR --> SeedSvc
        Boot --> SeedSvc
    end

    subgraph External["Persistence & External AI"]
        Mongo["MongoDB Atlas (config/db.ts)<br/>User · WarehouseReceipt · Pledge (E11000 Index)<br/>CustodyEvent · FlagEvent · SystemSettings"]
        Featherless["Featherless AI API<br/>POST /v1/chat/completions (5s timeout + fallback)"]
    end

    ApiClient -->|"HTTP /api/*"| Boot
    LedgerSvc --> Mongo
    AuthR --> Mongo
    ReceiptR --> Mongo
    PledgeR --> Mongo
    AuditR --> Mongo
    SeedSvc --> Mongo
    PledgeR -. "POST /api/receipts/incident-brief" .-> Featherless
```

---

## 2. Pledge Submission, Tamper Detection & `E11000` Enforcement

Traced across `client/src/pages/PledgeWorkflowPage.tsx`, `client/src/lib/api.ts`, `server/src/routes/pledgeRoutes.ts`, `server/src/models/Pledge.ts`, and `server/src/services/custodyLedger.ts`.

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

## 3. Pledge Workflow & 4-Eyes State Flow (`transitionPledge` & `releasePledge`)

Driven by `api.transitionPledge` (`POST /api/pledges/:id/transition`) and `api.releasePledge` (`POST /api/pledges/:id/release`) in `server/src/routes/pledgeRoutes.ts`.

```mermaid
stateDiagram-v2
    [*] --> requested : POST /api/pledges (lender maker)<br/>Receipt -> in_flight | Event -> PLEDGE_REQUESTED

    state "MongoDB Partial Unique Index Active (E11000 Blocks Competing Pledges)" as Guarded {
        requested --> custody_confirmed : transitionPledge('custody_confirmed')<br/>role = warehouse + 3-item checklist<br/>Event -> CUSTODY_CONFIRMED

        custody_confirmed --> verified : transitionPledge('verified')<br/>role = lender checker (!= makerUserId)<br/>re-checks SHA-256 + Ed25519 -> Event PLEDGE_VERIFIED

        verified --> active : transitionPledge('active')<br/>role = lender | sets fourEyesId & disbursedAt<br/>Receipt -> pledged | Events -> PLEDGE_DISBURSED + PLEDGE_ACTIVATED
    }

    active --> released : releasePledge() via POST /api/pledges/:id/release<br/>role = lender | Receipt -> released<br/>Event -> PLEDGE_RELEASED (Index slot freed)

    active --> defaulted : transitionPledge('defaulted')<br/>role = lender | Receipt -> released<br/>Event -> PLEDGE_DEFAULTED (Index slot freed)

    released --> [*]
    defaulted --> [*]
```

---

## 4. Cryptographic Proof Pack Export (`exportProofPack` → Offline CLI)

Traced across `client/src/components/shared/ProofPackModal.tsx`, `client/src/lib/api.ts`, `server/src/routes/auditAndPublicRoutes.ts`, and `client/public/verify-proofpack.js`.

```mermaid
flowchart TD
    A["ProofPackModal.tsx<br/>handleExport()"] -->|"api.exportProofPack(receiptId)"| B["api.ts<br/>POST /api/proofpack/:receiptId"]
    B --> C["auditAndPublicRoutes.ts<br/>requireAuth + findReceiptByIdOrNumber()"]
    C --> D["Query CustodyEvent[]<br/>sort(sequence: 1)"]
    D --> E["buildCanonicalReceipt(receipt)"]
    E --> F["Bundle JSON v1.0<br/>receipt + fingerprint + signature + public_key + custody_chain"]
    F -->|"Blob download"| G["proofpack-WR-XXXX.json"]
    G --> H["Offline CLI<br/>node verify-proofpack.js"]
    H --> I["1. SHA-256 canonical check<br/>2. Ed25519 SPKI verify()<br/>3. PrevHash chain walk"]
```
