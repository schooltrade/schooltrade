# Chat media playback report — December 12, 2026

## Root cause
The uploaded audio and video files were valid and their signed URLs worked outside the app. The app's Content Security Policy had `default-src 'self'` and no `media-src`, so Chromium blocked every signed audio/video URL before playback. The fix adds a narrow `media-src 'self' blob: https://*.supabase.co` rule; storage remains private.

## Changes
- Existing messenger and `chat-media` gateway retained; no replacement chat or login change.
- Audio/video controls now support play/pause, seek, volume, immediate mute/unmute without pausing, loading/error states, fullscreen and signed-URL retry.
- New Chrome recordings are converted to compact mono WAV where needed for wider Safari/iPhone compatibility; existing WebM, M4A, MP3 and OGG messages remain supported.
- Voice recording now has recording, preview, sending and sent states, with normal or listen-once mode.
- Listen-once receipts are backend-per-recipient records. Completed playback locks that recipient after refresh; group recipients are independent and the sender receives listened counts.
- Added message/conversation/recording transitions and a microphone-to-trash deletion animation with reduced-motion support.

## Verified
- 31 focused tests pass; TypeScript and preview build pass.
- Real backend: sender and recipient signed access; normal replay after refresh; idempotent consumption; sender cannot consume a recipient copy; consumed recipient loses future URL access; sender status updates.
- Real group check: two recipients independent, sender observed 1/2 then 2/2; all test group data deleted.
- Real app as sender and recipient: audio/video playback, refresh persistence, pause/resume, seek, volume, mute/unmute, fullscreen and listen-once lockout.
- Real fake-microphone browser recording: preview, upload, normal replay twice, mobile listen-once selection and sender playback.
- Microphone-to-trash animation; photo/video/voice deletion; mobile layout without horizontal overflow; no page errors.
- All temporary messages, media and group records removed.

## Remaining limits
- Physical iPhone Safari and Android hardware were not available; mobile checks used Chromium emulation. Fullscreen and playback passed desktop Chromium.
- The existing account-code login remains unchanged, as requested; anyone who knows another person's code can still act as that account. This pre-existing identity limitation is not solved by private storage.
