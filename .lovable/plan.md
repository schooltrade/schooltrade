# Chat media and Runner repair plan

## Existing messenger
- Extend the current photo/sticker message format with validated video and voice-message types, captions, duration metadata and safe previews.
- Add video selection/camera recording, preview/cancel, voice recording with elapsed time/waveform, playback speed and single-audio playback in `MessengerPanels`.
- Connect uploads and delivery through the existing `PrivateChats` flow and existing chat storage; show real upload progress/failure states and never send a message for a failed upload.
- Add confirmation and subtle exit/layout animation for deleting a user's own photo/video messages. Keep delete-for-everyone disabled unless backend authorization can enforce it.
- Preserve all existing messages, conversations, groups, stickers and Hebrew RTL layouts.

## Existing Runner game
- Patch the actual game bundle, not a replacement, after identifying root causes in its loading, coin, ramp and animation logic.
- Preload essential resources, cache nearby resources, retry failures and keep loading/rendering synchronized without changing mechanics or rewards.
- Restore visible, animated, exactly-once collectible coins; align ramp visuals and collisions; give death animation priority and reset it correctly on restart.
- Add focused regression tests where logic can be isolated, then exercise real gameplay at mobile and desktop sizes and inspect browser errors.

## Verification and limits
- Run the existing tests plus new focused tests, check the preview build and inspect responsive layouts.
- Verify actual chat uploads/playback/deletion only with authorized test conversations; distinguish fixture/UI checks from cross-user delivery.
- Preserve all data and unrelated features. Participant-only media confidentiality and delete-for-everyone require trustworthy server-verified account identity; those parts remain on hold until the media-privacy choice is answered.

## Technical details
- Reuse `chatContent.ts`, `messengerState.ts`, `PrivateChats.tsx`, `MessengerPanels.tsx`, the `chat-photos` bucket and existing group RPCs rather than adding a parallel messenger.
- Use `MediaRecorder` with supported MIME detection, object-URL cleanup and HTML media controls/fullscreen support.
- Apply any required additive database/storage policy changes through Lovable Cloud migrations, with participant authorization and storage cleanup enforced server-side.
