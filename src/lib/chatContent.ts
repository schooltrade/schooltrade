export type ChatContent =
  | { kind: "text"; text: string }
  | { kind: "sticker"; id: string }
  | { kind: "image"; path: string; caption: string };

const STICKER = /^\[\[sticker:([a-z0-9-]{1,40})\]\]$/;
const IMAGE = /^\[\[img:(chat\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpg|png|webp|gif))\]\]\n?([\s\S]*)$/;

export const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export function stickerContent(id: string) {
  return `[[sticker:${id}]]`;
}

export function imageContent(path: string, caption = "") {
  return `[[img:${path}]]${caption.trim() ? `\n${caption.trim()}` : ""}`;
}

export function parseChatContent(content: string): ChatContent {
  const sticker = content.match(STICKER);
  if (sticker) return { kind: "sticker", id: sticker[1] };
  const image = content.match(IMAGE);
  if (image) return { kind: "image", path: image[1], caption: image[2].trim() };
  return { kind: "text", text: content };
}

export function previewText(content: string) {
  const parsed = parseChatContent(content);
  if (parsed.kind === "sticker") return "מדבקה";
  if (parsed.kind === "image") return parsed.caption ? `📷 ${parsed.caption}` : "📷 תמונה";
  return parsed.text;
}

export function photoProblem(file: { type: string; size: number }): string | null {
  if (!PHOTO_TYPES[file.type]) return "אפשר לשלוח רק תמונות JPG, PNG, WEBP או GIF";
  if (file.size > MAX_PHOTO_BYTES) return "התמונה גדולה מדי (עד 8MB)";
  return null;
}
