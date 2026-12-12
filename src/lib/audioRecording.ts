/** Encode mono PCM as a widely supported 16-bit WAV, downsampling voice to 16 kHz. */
export function encodeVoiceWav(samples: Float32Array, sampleRate: number, targetSampleRate = 16000): ArrayBuffer {
  const rate = sampleRate > targetSampleRate ? targetSampleRate : Math.round(sampleRate);
  const length = Math.max(1, Math.floor(samples.length * rate / sampleRate));
  const buffer = new ArrayBuffer(44 + length * 2);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, 36 + length * 2, true); text(8, "WAVE"); text(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, length * 2, true);
  const step = sampleRate / rate;
  for (let i = 0; i < length; i++) {
    const position = i * step;
    const left = Math.min(samples.length - 1, Math.floor(position));
    const right = Math.min(samples.length - 1, left + 1);
    const sample = samples[left] + (samples[right] - samples[left]) * (position - left);
    const pcm = Math.max(-1, Math.min(1, sample || 0));
    view.setInt16(44 + i * 2, pcm < 0 ? pcm * 0x8000 : pcm * 0x7fff, true);
  }
  return buffer;
}

/** WebM/Opus recordings are converted so iPhones and Safari receive a playable file. */
export async function portableVoice(blob: Blob): Promise<Blob> {
  const type = blob.type.split(";")[0].toLowerCase();
  if (type === "audio/wav" || type === "audio/mp4" || type === "audio/mpeg") return blob;
  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const context = new AudioContextClass();
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const wav = encodeVoiceWav(decoded.getChannelData(0), decoded.sampleRate);
    await context.close();
    return new Blob([wav], { type: "audio/wav" });
  } catch {
    // Keep the original recording if this browser cannot decode it; playback still reports errors honestly.
    return blob;
  }
}
