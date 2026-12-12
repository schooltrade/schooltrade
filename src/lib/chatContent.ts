export const DELETED_CONTENT = "[[deleted]]";

export type ChatContent =
  | { kind: "deleted" }
  | { kind: "text"; text: string }
  | { kind: "sticker"; id: string }
  | { kind: "image"; path: string; caption: string }
  | { kind: "video"; path: string; seconds: number; caption: string }
  | { kind: "audio"; path: string; seconds: number; once: boolean };

const UUID = "[0-9a-f-]{36}";
const STICKER = /^\[\[sticker:([a-z0-9-]{1,40})\]\]$/;
const IMAGE = new RegExp(`^\\[\\[img:(chat\\/${UUID}\\/${UUID}\\.(?:jpg|png|webp|gif))\\]\\]\\n?([\\s\\S]*)$`);
const VIDEO = new RegExp(`^\\[\\[vid:(chat\\/${UUID}\\/${UUID}\\.(?:mp4|webm|mov))\\|(\\d{1,4})\\]\\]\\n?([\\s\\S]*)$`);
const AUDIO = new RegExp(`^\\[\\[aud:(chat\\/${UUID}\\/${UUID}\\.(?:webm|ogg|m4a|mp3|wav))\\|(\\d{1,4})(\\|once)?\\]\\]$`);

export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
export const AUDIO_TYPES: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav" };
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
export const MAX_VOICE_SECONDS = 120;

/** Base MIME type without codec parameters, e.g. "audio/webm;codecs=opus" → "audio/webm". */
export const baseType = (type: string) => type.split(";")[0].trim().toLowerCase();

export function stickerContent(id: string) { return `[[sticker:${id}]]`; }
export function imageContent(path: string, caption = "") {
  return `[[img:${path}]]${caption.trim() ? `\n${caption.trim()}` : ""}`;
}
export function videoContent(path: string, seconds: number, caption = "") {
  return `[[vid:${path}|${Math.max(0, Math.round(seconds))}]]${caption.trim() ? `\n${caption.trim()}` : ""}`;
}
export function audioContent(path: string, seconds: number, once = false) {
  return `[[aud:${path}|${Math.max(0, Math.round(seconds))}${once ? "|once" : ""}]]`;
}

export function parseChatContent(content: string): ChatContent {
  if (content === DELETED_CONTENT) return { kind: "deleted" };
  const sticker = content.match(STICKER);
  if (sticker) return { kind: "sticker", id: sticker[1] };
  const image = content.match(IMAGE);
  if (image) return { kind: "image", path: image[1], caption: image[2].trim() };
  const video = content.match(VIDEO);
  if (video) return { kind: "video", path: video[1], seconds: Number(video[2]), caption: video[3].trim() };
  const audio = content.match(AUDIO);
  if (audio) return { kind: "audio", path: audio[1], seconds: Number(audio[2]), once: audio[3] === "|once" };
  return { kind: "text", text: content };
}

export const isMedia = (c: ChatContent) => c.kind === "image" || c.kind === "video" || c.kind === "audio";
export const durationLabel = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function previewText(content: string) {
  const parsed = parseChatContent(content);
  if (parsed.kind === "deleted") return "הודעה זו נמחקה";
  if (parsed.kind === "sticker") return "מדבקה";
  if (parsed.kind === "image") return parsed.caption ? `📷 ${parsed.caption}` : "📷 תמונה";
  if (parsed.kind === "video") return parsed.caption ? `🎬 ${parsed.caption}` : "🎬 סרטון";
  if (parsed.kind === "audio") return parsed.once ? `🎤 הודעה קולית להאזנה חד־פעמית (${durationLabel(parsed.seconds)})` : `🎤 הודעה קולית (${durationLabel(parsed.seconds)})`;
  return parsed.kind === "text" ? parsed.text : "";
}

export function photoProblem(file: { type: string; size: number }): string | null {
  if (!PHOTO_TYPES[file.type]) return "אפשר לשלוח רק תמונות JPG, PNG, WEBP או GIF";
  if (file.size > MAX_PHOTO_BYTES) return "התמונה גדולה מדי (עד 8MB)";
  return null;
}
export function videoProblem(file: { type: string; size: number }): string | null {
  if (!VIDEO_TYPES[baseType(file.type)]) return "אפשר לשלוח רק סרטוני MP4, WEBM או MOV";
  if (file.size > MAX_VIDEO_BYTES) return "הסרטון גדול מדי (עד 25MB)";
  return null;
}
export function audioProblem(blob: { type: string; size: number }, seconds: number): string | null {
  if (!AUDIO_TYPES[baseType(blob.type)]) return "הדפדפן הקליט בפורמט שאינו נתמך";
  if (blob.size > MAX_AUDIO_BYTES) return "ההקלטה גדולה מדי";
  if (seconds < 1) return "ההקלטה קצרה מדי";
  if (seconds > MAX_VOICE_SECONDS + 1) return "הודעה קולית יכולה להיות עד 2 דקות";
  return null;
}
