const STORAGE_KEY = "schoolAccessToken";

export function getSchoolAccessToken(): string {
  try { return sessionStorage.getItem(STORAGE_KEY) || ""; } catch { return ""; }
}

export function setSchoolAccessToken(token: string) {
  try { sessionStorage.setItem(STORAGE_KEY, token); } catch { /* Storage may be unavailable in private browsing. */ }
}

export function hasSchoolAccessToken(): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(getSchoolAccessToken());
}

export function schoolAccessHeaders(): Record<string, string> {
  const token = getSchoolAccessToken();
  return token ? { "x-schooltrade-access": token } : {};
}
