# PledgeLock

> Real-time double-pledge and tamper detection for warehouse receipts — enforced by a MongoDB unique index, not paperwork. React + Node + MongoDB.

PledgeLock is a collateral pledge registry that blocks two fraud vectors in real time: pledging the same warehouse receipt to multiple lenders (stopped by a partial unique index) and pledging a receipt whose fields were altered after issuance (stopped by SHA-256 fingerprint verification). Hash-linked custody chain included.

**GitHub Topics:** `mongodb` `express` `react` `fintech` `fraud-detection` `warehouse-receipts` `hackodisha`

---

## Deterministic Fraud Gates

### 1. Vector 1 — Post-Issuance Field Tampering (`422 INTEGRITY_HASH_MISMATCH`)
Every e-NWR (electronic Negotiable Warehouse Receipt) is anchored at issuance by a canonical SHA-256 **Genesis Hash** computed over strictly alphabetical keys:

```js
JSON.stringify({
  commodity: String(commodity).trim(),
  quantityMT: Number(quantityMT),
  receiptNumber: String(receiptNumber).trim(),
  warehouseId: String(warehouseId).trim(),
})
```

- **Frontend parity:** `client/src/utils/browserHash.ts` uses the Web Crypto API (`crypto.subtle.digest('SHA-256', ...)`) to compute the byte-identical hash on every keystroke.
- **Server gate:** `POST /api/receipts/pledge` recomputes `computeGenesisHash` in `server/src/utils/hashUtils.js`. Any mismatch logs a `TAMPER_DETECTED` block to the custody chain and rejects the pledge with HTTP `422` (`INTEGRITY_HASH_MISMATCH`) plus an exact `fieldDiff` breakdown.

### 2. Vector 2 — Multi-Lender Double-Pledging (`409 DOUBLE_PLEDGE_DETECTED`)
Rather than relying on application-level read-then-write checks that can race under concurrent requests, `server/src/models/Pledge.js` enforces uniqueness at the **MongoDB storage engine level** with a partial unique index:

```js
pledgeSchema.index(
  { receiptNumber: 1 },
  { unique: true, partialFilterExpression: { status: 'ACTIVE' } }
);
```

- Attempting to insert a second `ACTIVE` pledge for the same `receiptNumber` throws MongoDB duplicate key error `E11000`.
- The server catches `err.code === 11000`, records a `DOUBLE_PLEDGE_BLOCKED` custody event, and returns HTTP `409` (`DOUBLE_PLEDGE_DETECTED`, `enforcedBy: "MONGODB_PARTIAL_UNIQUE_INDEX (E11000)"`) alongside the existing active lender's details.
- Because the unique index is **partial** (`status: 'ACTIVE'`), releasing a lien via `POST /api/receipts/:receiptNumber/release` transitions the pledge to `RELEASED` while preserving full audit history and allowing the receipt to be cleanly re-pledged.

### 3. Hash-Linked Custody Chain
Every lifecycle event (`MINTED`, `PLEDGE_APPROVED`, `DOUBLE_PLEDGE_BLOCKED`, `TAMPER_DETECTED`, `PLEDGE_RELEASED`) is persisted in `CustodyEvent` with a unique `(receiptNumber, sequence)` index and linked cryptographically:

```text
eventHash = SHA-256(canonicalStringify({ eventType, payloadSnapshot, previousHash, sequence }))
```

`GET /api/receipts/:receiptNumber/audit` runs `verifyCustodyChain(events)` to re-hash every block from `sequence: 0` and verify `event.previousHash === prev.eventHash`.

---

## Local Setup

### Prerequisites
- Node.js `>= 20.6.0` (uses native `process.loadEnvFile`)
- MongoDB Atlas or local MongoDB instance

### 1. Configure Backend (`server/`)
Set `MONGO_URI` in `server/.env`:
```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/pledgelock
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Install dependencies, sync indexes & seed the 5 sample Indian e-NWRs (including `WR-2026-8841`), and start the API server:
```bash
cd server
npm install
npm run seed
npm run dev
```

### 2. Start Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5000`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health check |
| `GET` | `/api/receipts` | List all receipts enriched with active liens + aggregate KPIs |
| `POST` | `/api/receipts/pledge` | Execute SHA-256 tamper check (`422`), partial unique index lock (`409`), or issue Lien Certificate (`200`) |
| `POST` | `/api/receipts/:receiptNumber/release` | Mark `ACTIVE` pledge as `RELEASED`, restore receipt to `AVAILABLE`, and append `PLEDGE_RELEASED` |
| `GET` | `/api/receipts/:receiptNumber/audit` | Return receipt, pledge history, ordered custody events, and live `verifyCustodyChain()` verification |
| `POST` | `/api/demo/reset` | Clear collections, sync indexes, and re-seed all 5 demo e-NWRs |
