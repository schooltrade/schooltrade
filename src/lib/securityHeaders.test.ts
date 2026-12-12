/// <reference types="bun" />
import { expect, test } from "bun:test";
import { securityHeaders } from "./securityHeaders";

test("private chat media and local recording previews are allowed by CSP", () => {
  expect(securityHeaders.csp).toContain("media-src 'self' blob: https://*.supabase.co;");
  expect(securityHeaders.csp).toContain("default-src 'self';");
});
