/// <reference types="bun" />
import { expect, test } from "bun:test";
import { audioContent, audioProblem, DELETED_CONTENT, imageContent, parseChatContent, photoProblem, previewText, stickerContent, videoContent, videoProblem } from "./chatContent";

const path = "chat/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.jpg";

test("deleted messages render as placeholders rather than media or text", () => {
  expect(parseChatContent(DELETED_CONTENT)).toEqual({ kind: "deleted" });
  expect(previewText(DELETED_CONTENT)).toBe("הודעה זו נמחקה");
});

test("a sent sticker is shown as a sticker", () => {
  expect(parseChatContent(stickerContent("good-luck"))).toEqual({ kind: "sticker", id: "good-luck" });
});

test("a sent photo keeps its caption", () => {
  expect(parseChatContent(imageContent(path, "המחברת שלי"))).toEqual({ kind: "image", path, caption: "המחברת שלי" });
});

test("typed text that only looks like a photo from elsewhere stays text", () => {
  expect(parseChatContent("[[img:https://evil.example/x.jpg]]").kind).toBe("text");
});

test("photos over 8MB or of other file types are refused", () => {
  expect(photoProblem({ type: "image/jpeg", size: 8 * 1024 * 1024 + 1 })).not.toBeNull();
  expect(photoProblem({ type: "application/pdf", size: 10 })).not.toBeNull();
  expect(photoProblem({ type: "image/png", size: 1000 })).toBeNull();
});

const vpath = "chat/11111111-1111-4111-8111-111111111111/33333333-3333-4333-8333-333333333333.mp4";
const apath = "chat/11111111-1111-4111-8111-111111111111/44444444-4444-4444-8444-444444444444.webm";

test("a sent video keeps its length and caption", () => {
  expect(parseChatContent(videoContent(vpath, 12.4, "טיול"))).toEqual({ kind: "video", path: vpath, seconds: 12, caption: "טיול" });
});
test("a voice message keeps its length and old recordings remain replayable", () => {
  expect(parseChatContent(audioContent(apath, 65))).toEqual({ kind: "audio", path: apath, seconds: 65, once: false });
});
test("listen-once is part of the voice message, not only a frontend state", () => {
  expect(parseChatContent(audioContent(apath, 8, true))).toEqual({ kind: "audio", path: apath, seconds: 8, once: true });
  const legacy = parseChatContent("[[aud:chat/11111111-1111-4111-8111-111111111111/44444444-4444-4444-8444-444444444444.webm|8]]");
  expect(legacy.kind === "audio" && legacy.once).toBe(false);
});
test("media pointing outside chat storage stays text", () => {
  expect(parseChatContent("[[vid:https://evil.example/a.mp4|3]]").kind).toBe("text");
  expect(parseChatContent("[[aud:chat/../x.webm|3]]").kind).toBe("text");
});
test("videos over 25MB and voice messages over 2 minutes are refused", () => {
  expect(videoProblem({ type: "video/mp4", size: 25 * 1024 * 1024 + 1 })).not.toBeNull();
  expect(videoProblem({ type: "video/mp4", size: 1000 })).toBeNull();
  expect(audioProblem({ type: "audio/webm;codecs=opus", size: 1000 }, 30)).toBeNull();
  expect(audioProblem({ type: "audio/webm", size: 1000 }, 200)).not.toBeNull();
});
