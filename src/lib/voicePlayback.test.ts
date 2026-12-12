import { expect, test } from 'bun:test';
import { shouldConsumeVoice } from './voicePlayback';

test('recipient consumes listen-once only after real playback finishes', () => {
  expect(shouldConsumeVoice(true, false, true, true, false)).toBe(true);
});
test('failed starts and interrupted playback do not consume', () => {
  expect(shouldConsumeVoice(true, false, false, true, false)).toBe(false);
  expect(shouldConsumeVoice(true, false, true, false, false)).toBe(false);
});
test('normal voice and sender playback never consume', () => {
  expect(shouldConsumeVoice(false, false, true, true, false)).toBe(false);
  expect(shouldConsumeVoice(true, true, true, true, false)).toBe(false);
});
test('duplicate completion events do not consume again', () => {
  expect(shouldConsumeVoice(true, false, true, true, true)).toBe(false);
});