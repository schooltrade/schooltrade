# Crypto infinite-loading repair — December 13, 2026

## Root causes reproduced

1. `CryptoGame` waited for `authSession` before creating any game state, but returned only its loading screen while that value was unresolved. The only code that discovered the session lived in `CryptoAccount`, which was rendered after that early return and therefore never mounted. The live app reproduced an indefinite spinner with no page error and no account panel.
2. Cloud requests had no deadline, so a stalled request could also leave loading pending indefinitely.
3. A high-precision fixture exposed a separate load-path issue: PostgREST's numeric column was converted to a JavaScript number in the edge function response. The JSON save retained the exact balance; the numeric response did not. Load responses now use the exact JSON decimal string.
4. Existing display calculations used Decimal.js's default 20-digit precision. The game and backend now both use 120 digits.

## Changes

- `src/components/games/CryptoGame.tsx`
  - Session discovery and auth subscription now start in the parent, independently of the loading render.
  - Loading has explicit session/local/cloud completion paths, a professional activity indicator and accurate stage text without fake percentages.
  - Cloud load failures produce a Hebrew RTL error and working Retry button.
  - Active initialization is shared per account/attempt; stale work cannot update a switched account.
  - Cloud saves reject malformed states rather than silently substituting a $20 balance.
  - Local browser storage is optional during cloud loading. An unreadable legacy save is marked present so a new empty cloud profile cannot silently replace it.
  - Market ticks are skipped while another cloud action is pending; action responses are account-scoped and strictly validated.
- `src/components/games/CryptoAccount.tsx`
  - The account card is controlled by the parent session instead of owning startup.
  - Sign-in, sign-up and sign-out have bounded requests and visible failure handling.
- `src/lib/cryptoCloud.ts`
  - Function calls have a 15-second abort timeout and retain backend error handling.
  - Legacy-save presence is explicit.
- `src/lib/cryptoLoading.ts`
  - Timeout/cancellation and active-load deduplication helpers.
- `src/lib/cryptoLoading.test.ts`
  - Five focused timeout, retry and deduplication regressions.
- `supabase/functions/crypto-game/index.ts`
  - Load responses preserve the exact JSON balance string instead of parsing the numeric column through JavaScript.
  - Explicitly present but invalid legacy saves cannot initialize a default replacement profile.

No migration, gameplay redesign, unrelated feature change or real-player data change was made. The deployed `crypto-game` function was updated.

## Verification actually completed

- 53 tests passed across 10 files, including timeout/abort, duplicate initialization, retry, account isolation, exact arithmetic, upgrades/achievements/statistics preservation and all existing library regressions.
- TypeScript check passed.
- Reproduced the original deadlock through real Schooltrade login and Games navigation before fixing it.
- Isolated existing-save account, desktop Chromium:
  - Exact `123456789012345678901234567890.12` balance loaded and displayed with high-precision formatting.
  - One load during a two-second delayed initialization.
  - Refresh and repeated close/reopen completed with one load per mount.
  - Failed function request produced the Hebrew error; Retry recovered the same save.
  - A subsequent market action saved successfully; database still contained exact balance, mining level 7, first-trade achievement and nine trades.
  - No page errors.
- Separate fresh account, 428×688 mobile Chromium:
  - New account initialized exactly $20 with the existing 90-coin catalog.
  - A deliberately unresolved request exited loading at the 15-second deadline with a Hebrew error.
  - Retry, market save, restart and balance restoration passed.
  - No page errors or horizontal overflow.
- Database readbacks confirmed revision advancement and preserved progress.
- Temporary Crypto states, requests, ledger rows and the temporary Schooltrade login were removed. Test auth users are isolated tooling accounts; no real player accounts or saves were accessed.

## Limits

Physical iPhone/Android devices were not tested; mobile coverage was Chromium emulation. Existing upgrades and achievements were verified in the saved state and database because this game has no dedicated display for them. No real player account was used for destructive or failure testing.
