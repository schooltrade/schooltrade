/// <reference types="bun" />
import { expect, test } from "bun:test";
import { encodeVoiceWav } from "./audioRecording";

test("voice WAV encoding produces a mono 16 kHz PCM file", () => {
  const wav = encodeVoiceWav(new Float32Array(48000).fill(0.25), 48000);
  const view = new DataView(wav);
  expect(String.fromCharCode(...new Uint8Array(wav, 0, 4))).toBe("RIFF");
  expect(String.fromCharCode(...new Uint8Array(wav, 8, 4))).toBe("WAVE");
  expect(view.getUint16(22, true)).toBe(1);
  expect(view.getUint32(24, true)).toBe(16000);
  expect(view.getUint16(34, true)).toBe(16);
  expect(wav.byteLength).toBe(44 + 16000 * 2);
});

test("two minutes of converted voice stays below the 10MB upload limit", () => {
  const wav = encodeVoiceWav(new Float32Array(48000 * 120), 48000);
  expect(wav.byteLength).toBeLessThan(10 * 1024 * 1024);
});
