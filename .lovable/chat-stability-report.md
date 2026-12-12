# Chat stability and listen-once repair

## Confirmed causes

The previous chat did not refresh the browser page, but both private and group conversations called `loadMessages` every eight seconds. Every call set `loadingMessages=true`. The message view then rendered the spinner instead of the messages, unmounting audio and video players. Broadcast delivery and local sends also called this same full-history loader. This interrupted media, prevented reliable `ended` completion, and drove repeated scroll-to-bottom effects. The private-message Postgres subscription was not backed by a published chat table.

Listen-once completion relied on `ended`, but player removal could prevent it. Voice status was fetched on every timeline change, while the emitted `listened` broadcast had no listener. Recipients received ordinary one-hour signed URLs without an atomic playback reservation, so concurrent devices could both start before either wrote a receipt.

## Changes

- Removed message/history and group-list intervals. Open a conversation once, subscribe once, clean up its channel and online/visibility listeners on leaving.
- Existing data-free broadcasts now fetch new rows incrementally or the affected message by ID through the participant-checked `chat-media` function. Reconnect/return reconciles missed updates by merging, without a loading screen. Inactive conversations retain unread notifications.
- Keep message identities and cached normal media URLs stable. Only follow new messages when already near the bottom; preserve the scroll position while reading earlier messages.
- Fetch once status when once-message IDs change and on `listened`, reconnect or page return, not every unrelated message update.
- Added service-only `chat_voice_playbacks` and atomic reserve/complete functions. The normal `view` endpoint does not issue recipient once URLs. `beginVoice` reserves a unique recipient token and a 150-second URL; simultaneous reservations return conflict without consumption. Completion validates that token and writes the existing per-recipient receipt.
- The player consumes only after actual `playing` and `ended`, disables once seeking/replay after completion, retries failed receipt saves, and retries network errors using its existing reservation when still valid. Normal voice and sender playback do not reserve or consume.
- No existing account, session, message, conversation or media was migrated or reset.

## Verification

- 41 library regression tests passed; current platform code check passed.
- Live backend: concurrent requests yield one reservation and one conflict; reserving alone does not consume; fake completion tokens and nonparticipants are rejected; completed recipients cannot reserve again.
- Separate real test accounts: realtime new delivery, same audio element playing beyond 12 seconds with no emptied/loading events, preserved draft, once playback and completion, live sender status, refresh and second-browser lockout, normal replay, independent group recipients and real fake-microphone recording/upload/playback passed.
- Additional live checks: scroll preservation, failed storage request without consumption and successful reservation reuse, video uninterrupted by incoming text, delete-for-everyone tombstone and per-user hide passed.
- Final combined regression run passed: stable playback, scroll, refresh/device lockout, network recovery, independent group listens, recording through incoming messages, inactive unread updates, mobile layout and no page errors. Temporary test media was deleted through the chat gateway; isolated test users, conversations, groups, tombstones, hides, reservations and streaks were removed.

## Limits

Physical iPhone Safari and Android devices were not tested. A playback reservation expires after 150 seconds; an unfinished recording can then be retried, without being incorrectly marked consumed. The unchanged account-code login still means possession of a code permits impersonation. Signed media URLs are bearer links until expiration, and a browser that already downloaded media cannot be forced to forget it; this is application-enforced listen-once, not DRM. No claim is made that signed URLs can be instantly revoked or downloaded bytes made unreplayable.
