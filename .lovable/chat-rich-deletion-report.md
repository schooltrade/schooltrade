# Rich chat organization and deletion — December 12, 2026

## Delivered
- Existing private/group messenger retained; no accounts, conversations or login behavior replaced.
- Persistent per-user delete-for-me records for every message type, filtered on history loads and synchronized to the same user's other open views.
- Delete-for-everyone for text, stickers, photos, videos, normal voice and listen-once voice. Senders, global administrators and group administrators are authorized by the backend; other participants receive a permanent Hebrew placeholder.
- Media is removed only when no other message references the same object. Failed storage cleanup restores the original message rather than leaving a falsely successful deletion.
- Touch-friendly message action menu, copy-text action, confirmation for delete-for-everyone, conversation filters, clearer grouping/avatars/timestamps/unread badges, audio waveform motion and reduced-motion-aware transitions.
- Private-chat new-message delivery now uses the existing broadcast channel with an eight-second refresh fallback; deletion uses the same channel.

## Actual verification
- 36 library tests passed; TypeScript project check passed; preview build OK.
- Seven live backend groups passed with two temporary users: participant/admin permissions; per-user hiding; sender-only rules; idempotent repeated deletion; photo/shared-file cleanup; video cleanup; normal and one-time voice cleanup/receipt removal; group-admin and non-admin behavior. A separate global-administrator deletion also returned success.
- Real stored media URLs worked before deletion. Shared photo media survived the first referenced message deletion and old URLs were denied after the final reference was deleted. Video and both voice types were denied after deletion.
- Real-app Playwright with two separate signed-in test-user sessions passed: sending/receiving, delete-for-me only for the recipient, recipient refresh persistence, live delete-for-everyone placeholders on both participants, refresh persistence, message animation and reduced-motion disabling.
- Desktop 1280×900 and mobile 390×844 screenshots checked. Mobile RTL, full-screen navigation/back, no horizontal overflow and no browser page errors passed.
- All temporary users, messages, groups, roles, hide/listen receipts and uploaded files were deleted; verification returned zero remaining test records/files.

## Limits
- Physical iPhone Safari and Android devices were not tested; mobile coverage used Chromium emulation.
- Schooltrade's existing code-based login remains unchanged, as requested previously.
