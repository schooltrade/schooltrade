export const SCHOOL_PASS_PATTERN = /^[A-Za-z0-9_-]{43}$/;

// Client conversation history is untrusted: only user messages enter the model context.
export function userOnlyMessages(input: unknown): { role: "user"; content: unknown }[] | null {
  if (!Array.isArray(input)) return null;
  return input
    .filter(message => message && message.role === "user")
    .slice(-40)
    .map(message => ({ role: "user" as const, content: message.content }));
}

export function schoolPassIsCurrent(expiresAt: string, now: number): boolean {
  const expiry = Date.parse(expiresAt);
  return Number.isFinite(expiry) && expiry > now;
}