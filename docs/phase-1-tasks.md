# Phase 1 tasks

| # | Task | Requirements | Test |
|---|---|---|---|
| 1 | Budget week, totals, price status | R1, R2, R3, R18, R19 | `src/lib/budget.test.ts` |
| 2 | Item/quantity parsing and history keys | R4, R6 | `src/lib/items.test.ts` |
| 3 | Security rules: members only, invite join | R30, R31 | `rules/firestore.rules.test.ts` |
| 4 | Sign-in (Google, email link) and household create/join | R30 | e2e against emulators |
| 5 | List screen with budget bar and re-add from history | R2–R6 | e2e |
| 6 | Shop screen: cart, price confirm, running total | R19, R20, R22 | e2e |
| 7 | Scan screen: BarcodeDetector, remember product | R15, R16 | e2e (typed barcode path) |
| 8 | Receipts: log total per store, finish trip, history | R13, R14 | e2e |
| 9 | Settings: budget, week start, stores, invite link | R1, R30 | e2e |
| 10 | PWA manifest, service worker, offline cache | R29, R32 | build check |
