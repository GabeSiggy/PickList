# Grocery Bot

A shared grocery list and weekly budget for one household, built as an installable web app
for Chrome on Android. This is **version 1 (Phase 1)** of the
[product spec](https://claude.ai/artifact/VvkyJ8CL74cUfbmTMgBAbi).
Tech spec: [docs/phase-1-tech-spec.md](docs/phase-1-tech-spec.md). Tasks: [docs/phase-1-tasks.md](docs/phase-1-tasks.md).

## What version 1 does

- **List**: plan the week at home. Items have quantity, unit, brand, a price, and essential or optional.
  The budget bar shows budget, spent this week, remaining, list total, and how far over or under you are.
  "Buy again" chips re-add past items in one tap with the last price you paid.
- **Shop**: the same list becomes the trip. Pick the store, tap an item, confirm or fix the shelf price,
  and it goes in the cart. The running cart total and "left after cart" update instantly on both phones.
- **Scan barcode**: uses Chrome's built-in barcode reader. The first scan of a product asks its name once;
  after that a scan needs only the price.
- **Finish trip**: type the receipt total. Cart items leave the list and go into "buy again" history.
- **Receipts**: log any receipt, and see each week's budget versus actual.
- **Settings**: weekly budget, week start day, your stores, invite link, sign out.
- Works with a weak signal: the list is stored on the phone and edits sync when you reconnect.

## Set up Firebase (one time, free plan, about 10 minutes)

1. Go to <https://console.firebase.google.com>, **Create a project** (e.g. `grocery-bot-sigman`). Google Analytics is not needed.
2. **Build > Authentication > Get started**. Under **Sign-in method**, enable **Google**, and enable
   **Email/Password** with **Email link (passwordless sign-in)** turned on.
3. **Build > Firestore Database > Create database**, pick a US location, start in **production mode**.
4. **Project settings > Your apps > Web (`</>`)**, register an app called Grocery Bot. Copy the config values into
   a new file `.env.local` (see `.env.example`).
5. On your computer:
   ```bash
   npm install
   npx firebase login
   npx firebase use --add        # pick your project
   npm run deploy                # builds and publishes the app and the security rules
   ```
6. Open `https://<your-project>.web.app` in Chrome on your phone, sign in, create the household,
   set the budget in **Settings**, then tap **Invite someone** and send the link to your wife.
   In Chrome's menu choose **Add to home screen** (or **Install app**).

## Develop and test

Needs Node 20+ and Java 25+ (for the Firebase emulators).

```bash
npm run dev:emulated   # app against local emulators (run `npm run emulators` in another terminal)
npm test               # budget and item logic (R1–R6, R14–R19)
npm run test:rules     # security rules: only household members see household data (R30, R31)
npm run test:e2e       # two phones: invite, shared list, shop, scan, offline, receipt (Phase 1 "done when")
```

Every test names the requirement it checks.
