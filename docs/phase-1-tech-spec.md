# Phase 1 tech spec: shared list and budget

Source of truth: [Grocery Bot product spec](https://claude.ai/artifact/VvkyJ8CL74cUfbmTMgBAbi).
Phase 1 covers **R1–R6, R13–R16, R18–R20, R22, R29–R32**.

Done when (from the product spec): both users edit one list on their phones, the list
shows total versus budget, a week's receipt can be logged, and scanning an item and
typing its price takes under 10 seconds.

## Stack

| Concern | Choice | Why |
|---|---|---|
| App | React + TypeScript, built with Vite | Small, fast, one codebase for both phones |
| Install / offline shell | `vite-plugin-pwa` (Workbox precache + web manifest) | R29: add to home screen, opens like an app |
| Sign-in | Firebase Auth: Google, and emailed sign-in link | R30 |
| Data + sync | Cloud Firestore with persistent local cache | R5/R32: live sync in seconds, offline edits queue and sync later |
| Access control | Firestore security rules (`firestore.rules`) | R31 |
| Hosting | Firebase Hosting | Free tier, private `*.web.app` address |
| Barcodes | Chrome's built-in `BarcodeDetector` | R15; both users are on Android Chrome. Typed barcode is the fallback. |

Everything above fits in Firebase's free (Spark) plan for a two-person household.

## Data model (Firestore)

```
users/{uid}                     { householdId, name, email }
invites/{code}                  { householdId, createdBy, createdAt }
households/{hid}                { name, members[], memberNames{}, weeklyBudget,
                                  weekStartDay (0=Sun..6=Sat), stores[], createdBy, joinCode? }
households/{hid}/items/{id}     { name, quantity, unit, brand, essential, store,
                                  price, priceSource, priceAt, priceStore, barcode,
                                  inCart, cartPrice, updatedBy, updatedAt }
households/{hid}/products/{barcode}  { barcode, name, size }               (R16)
households/{hid}/prices/{id}    { productKey, name, store, price, source,
                                  capturedAt, capturedBy }                  (R15, R18)
households/{hid}/trips/{id}     { weekKey, date, store, receiptTotal, itemCount, loggedBy, loggedByName } (R13)
households/{hid}/history/{key}  { name, quantity, unit, brand, essential, timesBought,
                                  lastBoughtAt, lastPrice, lastStore, barcode }   (R6)
```

* `price` on an item is the price of **one** unit of `quantity` (one gallon, one box, one lb).
  Line total = `quantity × price`.
* `priceSource` is `scan` (barcode in store), `manual` (typed), or `receipt` (last paid).
* Price status (R18, R8): a `scan` or `manual` price is **live** for 7 days, then an
  **estimate**. `receipt` prices are always estimates. Items with no price are **unpriced**
  and the totals say how many are missing.

## Budget math (`src/lib/budget.ts`, unit tested)

* `weekStart(date, weekStartDay)` → the local date the current budget week began; `weekKey` is its `YYYY-MM-DD`.
* **Spent this week** = sum of `receiptTotal` of trips whose `weekKey` is this week.
* **Remaining** = budget − spent.
* **List total** = sum of line totals of items not yet in the cart (the plan).
* **Over/under** = remaining − list total (negative means over; R3 flag).
* **Trip (R19/R20)**: cart total = sum of `quantity × (cartPrice ?? price)` for items in the cart;
  left after cart = remaining − cart total; projected = left after cart − rest of the list.

## Screens

1. **List** – budget bar (R2), items with price/status badges, add item form (R4),
   one-tap re-add from history (R6), essential/optional flag.
2. **Shop** – the same list as a trip (R19): tap to put an item in the cart and confirm or
   change its price (R20); add/remove during the trip (R22); running totals; Scan button.
3. **Scan** – camera + `BarcodeDetector` (R15); known barcode → price pad only;
   new barcode → match to a list item or add new, name/size asked once (R16).
4. **Receipts** – log receipt total per store (R13), finish trip (moves cart items into
   history and off the list), weekly budget vs actual history (R14).
5. **Settings** – weekly budget and week start day (R1), stores, invite link (R30), sign out.

## Security rules (R31)

* A household and everything under it is readable and writable only by its `members`.
* A user can create a household only with themselves as the sole member.
* A non-member can add **only themselves** to `members`, and only by presenting a valid
  invite code (`joinCode`) that points to that household.
* `users/{uid}` is readable/writable only by that user.
* Rules are tested against the Firestore emulator (`npm run test:rules`).

## Out of scope for Phase 1

Live store prices (Kroger, Walmart/SerpApi), store plans and trims, link and screenshot
pasting, shelf-tag photos, Android share target. These are Phases 2–3.
