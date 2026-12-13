# Selected security fixes — December 13

Scope: the 69 findings selected by the user only. No other finding is marked fixed or ignored.

## Verified changes

- School registration requires a randomly generated, hashed, expiring server-issued school pass. A forged browser flag does not authorize registration.
- Account codes for new registrations are generated on the server with cryptographic randomness. This does not make legacy code-only login a secure identity system.
- AI chat and image generation require a current school pass before paid requests. School passes authorize community access only, not ownership of any student's account.
- Caller-supplied assistant/system messages are excluded from model context; legitimate user image messages remain supported.
- Public account insertion and premium-field updates, subscription insertion, subscription expiration, photo-counter reset and rate-limit mutation are denied through their direct database entry points.
- The new school-access endpoint never activates membership or runs expiration for caller-selected account codes. Premium status is read-only; redemption is explicitly refused pending trusted ownership.
- Public marketplace MCP tools are no longer advertised or bundled. The manifest advertises public news and public books only. The MCP deployment was withheld by the platform until the next publish, so its two findings remain open.

## Checked rule and surfaces

Rule: private account data and sensitive changes must be limited to the verified owner or an authorized administrator.

Read in this turn:

- LoginForm, RegistrationForm, SchoolCodeGate and Index: registration/school gate fixed; code-only personal login and browser-restored identity remain unsafe and await an approved recovery/sign-in migration.
- Index and PremiumCodeRedemption, subscription policies and maintenance functions: direct premium/subscription writes and public maintenance calls fixed; membership automation is paused, not claimed secure or fully restored.
- PrivateChats, GroupDialogs callers, group database functions and chat-media: supplied account codes are still not independent identity proof; group/chat ownership fixes and revoked-media retrieval need the identity decision. Existing one-hour media capabilities remain an open finding.
- ShopTab, HalloweenShop callbacks, SkinAvatar and shop database functions: account-specific RPCs remain code-selected; they require a trusted session without removing legitimate purchases or community inventory features.
- PostsList, CreatePost and AdminPanel: reads, bids, comments, deletion and account deletion remain affected by selected permissive policies; tightening them without secure identity would disable existing user flows.
- BooksTab, Avatar3DTab and their database policies: private books/owner mutations and avatar visibility still require authenticated binding.
- DailyStreak and streak functions: owner identity and direct streak writes still need migration.
- KeifConverter, KeifLeaderboard and keif_convert: local game balances are not authoritative reward evidence; no claim of secure conversion.
- Leaderboard and submitScore: fabricated score submission needs server-authoritative gameplay validation; no claim of a fix from simple numeric limits.
- schooltrade-bot and both public marketplace MCP implementations: AI gate/history fixed; marketplace MCP removed from authored and generated entries, publish pending.
- schooltrade-photos upload policy and CreatePost/SchoolNews upload paths: owner-bound upload policies await verified sessions to avoid breaking existing uploads.

## Verification

- 58 tests passed, including five new school-pass/AI-history boundary tests and the existing chat/game regressions.
- Browser: forged legacy school flag stays gated; invalid school credential rejected; real school verification opens existing registration; no page errors.
- Live endpoints: unverified registration/chat/image calls rejected; verified registration worked with one isolated test user; ordinary premium status remained false; school membership alone cannot redeem premium for another account.
- Direct database HTTP requests returned permission-denied errors for account/subscription insertion and all three restricted maintenance functions.
- Database readback confirmed removed policies and service-only maintenance grants.
- The temporary test account and identified test school passes were removed; unrelated school passes were left untouched. No real account, balance, purchase, message, post or subscription was intentionally altered.
- Latest compilation checks passed.

## Open dependencies

11 selected findings are fixed; 58 remain open, including two awaiting MCP publishing. The management tool cleared ten and confirmed the subscription-policy finding was already resolved. No findings are ignored.

The user was asked to approve adding a private PIN/password and a trusted recovery process for existing exposed account codes. No approval was received in this turn. A PIN alone cannot safely bind an existing account using its previously exposed code; recovery must be independently verified. No Google or school email requirement has been added.

No hourly expiration job was installed despite the earlier proposed progress note; automatic membership activation and unattended expiry still await a trusted server workflow. Existing stored entitlements and subscriptions were left in place.

No physical-device test, full security rescan or penetration test was run. The app is not claimed secure overall.