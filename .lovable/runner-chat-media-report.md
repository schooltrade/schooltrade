# Runner and chat-media update report

## 1. Video messages
Not added. The user chose to wait for secure account sign-in rather than reuse storage that technically capable anonymous visitors can access. No video controls, uploads or database records were introduced.

## 2. Audio messages
Not added for the same participant-privacy reason. No recording was simulated and no audio upload was reported as saved.

## 3. Media deletion
Not added. Persistent, participant-authorized deletion and safe storage cleanup depend on the same secure identity boundary. Existing photos and message history were not changed.

## 4. Runner asset loading
The live game uses procedural React/Three.js geometry, not missing image textures. Its entire world shared a Suspense boundary with a remote `city` HDR environment, so a slow or failed HDR request could leave the scene blank. The HDR dependency was removed in favor of the existing built-in lights, as required by the project rendering rule. The Tailwind runtime is now served locally, so the game makes no external asset requests. Existing track segments are still created ahead of play and recycled; reusable procedural assets and collision IDs were preserved. Background-audio and delayed-restart cleanup was added.

## 5. Invisible coins
Coin data contained `x`, `y`, and `z`, but the renderer read the nonexistent `position` property. Rendering now uses `[n.x,n.y,n.z]`. The previously unused animation ref is now attached per coin, so coins spin without rotating the whole world. The existing collected-ID Set still marks a coin before awarding it, preventing repeat collection. In live play, a coin disappeared and the coin counter became 1; score transitions included the existing +50 reward plus ordinary time-based points.

## 6. Inverted train ramps
The collision ramp rises as Z decreases, while the visible deck used a negative X rotation and sloped the opposite way. The deck now uses `+0.44` radians, matching the existing entrance, slope and collision formula. Live gameplay showed the character climbing the ramp and continuing onto a train. No speed, scoring, difficulty or collision dimensions were changed.

## 7. Death animation and restart
The character's limb callback kept applying running/jumping/sliding poses independently of the game-over state. Death now has priority and transitions limbs into a defined fallen pose while retaining the existing fall/camera treatment. Starting a new run resets lane, vertical velocity, grounded/jump/slide flags, timers and character transforms. Death no longer regenerates the crashed world; a new run still does. Restart was visually verified upright. The death character is often obscured by the collided train and close camera, so a clear full-body death pose was not visually confirmed in every run.

## 8. Tests performed
- `node --check` passed for the game bundle and local Tailwind runtime.
- 23 Bun tests passed, including eight Runner regression tests and all existing messenger/moderation tests.
- Preview build log reports `build OK`.
- Actual Runner played in Chromium at 1280×900 and mobile-sized 390×844 with touch enabled.
- No browser console errors, failed requests, external requests or horizontal overflow occurred in those runs.
- Coins were seen and collected; ramp/train interaction, game over and restart were exercised.
- Three observed first-coin transitions preserved one coin and the +50 reward alongside normal time scoring.

## 9. Remaining issues and limits
- Video, voice and media deletion remain blocked until secure sign-in, by the user's explicit choice.
- No physical iPhone or other physical device was tested; mobile checks used Chromium emulation.
- Long-duration memory/performance profiling was not performed, so no absolute no-leak or no-performance-drop claim is made.
- The matching original Runner source was not present; fixes were tightly scoped patches to the shipped bundle.
- Cross-user chat upload/playback/deletion tests were not applicable because those features were held.
