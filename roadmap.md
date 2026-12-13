# Schooltrade major update

## December 13 selected security fixes
- [x] Require expiring server-verified school passes for registration and AI; reject fabricated assistant/system history. Reject direct account registration, premium updates, subscription inserts and public maintenance calls. 58 tests and browser/endpoint checks passed.
- [ ] Deploy the removal of public marketplace MCP tools (code and manifest checked; deployment waits for publishing).
- [ ] Secure remaining account, group, shop, streak, marketplace, book, avatar and storage ownership paths (waiting for approval of secure personal sign-in and trusted recovery for existing exposed account codes; do not bind by code possession).
- [ ] Validate game scores and currency from authoritative gameplay rather than local balances (requires agreement on migrating local gameplay/reward submission).
- [ ] Restore secure membership activation and unattended expiry through a trusted account workflow; existing membership records are preserved. No hourly scheduler was installed.

## December 13 Crypto loading scope
- [x] Reproduce and identify the exact infinite-loading cause across authentication, cloud loading and initialization effects.
- [x] Make required loading bounded and recoverable without resetting or overwriting existing exact-precision progress; keep optional services non-blocking.
- [x] Test fresh/existing sessions, slow and failed requests, refresh/reopen cleanup and saves; 53 tests plus two-account desktop/mobile browser checks passed. Physical devices and real player accounts were not used.

## December 12 chat stability fixes
- [x] Remove full-history polling and keep players, scroll and composer stable during realtime updates.
- [x] Reserve listen-once playback per recipient, consume only after completion, synchronize status and test separate accounts; 41 tests plus live two-account/device/group/network/recording checks passed. Physical devices remain untested.

## December 12 rich chat scope
- [x] Add persistent delete-for-me and sender/admin delete-for-everyone for text, stickers and every media/voice type, with placeholders, safe media cleanup and live synchronization.
- [x] Refine the existing messenger organization and add reduced-motion-aware message, menu, conversation and deletion transitions.
- [x] Test deletion permissions, two-account/refresh behavior, media cleanup, mobile/desktop RTL and existing chat regression flows; report actual coverage. Physical-device testing remains untested.

## December 12 scope
- [x] Add video and voice messages to the existing private and group chats, including previews, recording controls, playback and failure handling through the participant-checked media gateway.
- [x] Add persistent deletion for a user's own photo/video/voice messages with confirmation, consistent trash controls and microphone-to-trash animation.
- [x] Fix the CSP media-src root cause that blocked real signed audio/video URLs; add compatible voice encoding, refreshed URLs, playback errors, seek, volume, mute and fullscreen controls.
- [x] Add backend per-recipient listen-once voice receipts, independent group states, sender listened status and refresh/device persistence.
- [x] Verify real sender/recipient audio and video, normal replay, two-recipient listen-once behavior, recording, deletion, desktop and emulated mobile layouts. Physical iPhone Safari remains untested.
- [x] Diagnose and fix Runner asset loading, invisible coins, inverted train ramps and post-death animation state without changing gameplay or rewards.
- [x] Run 23 focused tests plus real desktop/mobile-sized gameplay checks; verify coins, ramp interaction, death/restart, local assets and console/network behavior. Physical-device, long-run memory and chat media checks remain unverified by choice/design.

## December 4 scope
- [ ] Add a separate secure email/password sign-in inside Crypto only (user-approved exception to login preservation); leave Schooltrade authentication unchanged.
- [ ] Move Crypto money and complete progress to authenticated account records with exact arithmetic, atomic saves and idempotent legacy import; never overwrite newer cloud data or import logged-out saves.
- [ ] Review and upgrade every existing Christmas event asset and visual section while preserving IDs, ownership, prices, dates, rewards and event logic.
- [ ] Test migration idempotency, account isolation, refresh/device persistence, precision and Christmas ownership/purchase preservation; report any authentication-dependent checks honestly.

## November 5 scope
- [ ] Dec 1: WhatsApp-style chat look, groups, stickers and photo sending (user accepted photos are not truly private until secure sign-in).
- [x] Upgrade existing messenger layout, conversation/message search, multiline composer and mobile back navigation; timeline ordering/deduplication verified with 11 tests and desktop/mobile UI fixtures, not real-user sending.
- [ ] Persist participant-only conversation hiding with confirmation (blocked: trusted account binding).
- [ ] Add backend-authorized groups, private image uploads and original stickers (blocked: trusted account binding).
- [ ] Implement secure own-account-code tab (blocked: trusted account binding).
- [ ] Implement authoritative Crypto cloud persistence, approved legacy import and uncapped exact rewards (blocked: trusted account binding).
- [ ] Verify requested flows with real authorized accounts (blocked: zero Auth accounts and no trusted legacy binding); partial report saved in .lovable/messenger-update-report.md.

- [x] Audit existing identity, permissions, games, messaging, bot and moderation; confirm live core policy exposures.
- [x] Document approved implementation plan.
- [ ] Agree safe legacy-account recovery (blocked: described verification is account-code possession, not independent proof after exposure).
- [ ] Protect account/school credentials and migrate authorization without losing data (blocked: trusted delivery/approval for rotated legacy credentials).
- [ ] Move Crypto progress and validated high-precision rewards to Cloud; migrate local saves idempotently with administrator approval of legacy balances.
- [ ] Correct actual Club ×2 rewards across eligible normal games.
- [x] Remove frontend Club gates and monthly chat/message quotas; share the existing chat across all entry points, retain old conversations, expose free bot navigation (nine tests passed; public preview loads without runtime errors).
- [ ] Secure messaging/bot server authorization and abuse protection; verify two-user sending (blocked: no secure legacy-account binding or managed auth users; frontend access is not server authorization).
- [x] Redesign existing chats; desktop/mobile presentation verified separately from backend authorization.
- [ ] Add private photos and group conversations (blocked: trusted account binding).
- [ ] Implement real voice calling and identify required TURN configuration.
- [x] Fix content-filter response handling so backend blocks, network errors and malformed results do not authorize publication; six regression tests.
- [ ] Repair multilingual server-side moderation across user-generated content and enforce it on authoritative writes.
- [ ] Add private own-account-code navigation view.
- [ ] Perform ownership/security audits, end-to-end tests and final report.

## Remaining dependencies
- Legacy account binding must use trusted recovery/delivery, not previously exposed code possession; preserve the internal-code login experience without requiring Google or school email.
- Authenticated Crypto saves/rewards, private photos/groups, authoritative moderation and code recovery depend on that binding. They are not implemented or verified.
- Reliable cross-network voice calling also needs a TURN service and two-device verification.