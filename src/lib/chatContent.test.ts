/// <reference types="bun" />
import { expect, test } from "bun:test";
import { imageContent, parseChatContent, photoProblem, stickerContent } from "./chatContent";

const path = "chat/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.jpg";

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
