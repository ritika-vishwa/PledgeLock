# PledgeLock
PledgeLock is a collateral pledge registry that blocks two fraud vectors in real time: pledging the same warehouse receipt to multiple lenders (stopped by a partial unique index) and pledging a receipt whose fields were altered after issuance (stopped by SHA-256 fingerprint verification). Hash-linked custody chain included.
