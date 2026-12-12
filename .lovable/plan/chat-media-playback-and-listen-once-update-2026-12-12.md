# Chat media playback and listen-once update

1. Reproduce the current audio/video failure against real chat media, then repair URL loading, MIME handling and playback without opening storage publicly.
2. Replace fragile native-only controls with accessible play/pause, progress, seek, volume, mute/unmute and fullscreen controls that preserve position and refresh expired signed URLs.
3. Add optional listen-once voice messages using backend per-recipient consumption records and participant-checked playback authorization; normal voice messages remain replayable and the sender sees listener status.
4. Add recording-state transitions, message entrance/conversation transitions, playback progress motion and a microphone-to-trash deletion animation, with reduced-motion support.
5. Preserve all existing messages, media, accounts, conversations and the current login. Keep changes inside the existing messenger and `chat-media` gateway.
6. Test backend authorization, normal replay, independent listen-once consumption, refresh persistence, deletion, desktop/mobile layouts and playback behavior. Report physical iPhone Safari separately if only emulation is available.

## Technical notes
- Extend the existing media marker compatibly so old voice messages still parse.
- Add only the consumption data and gateway actions needed for listen-once playback; no parallel chat tables or replacement messenger.
- Use short-lived signed media URLs and retry once with a fresh URL after a media load/playback failure.
