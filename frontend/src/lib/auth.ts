const ACCESS_KEY = "fittrack_access";
const REFRESH_KEY = "fittrack_refresh";

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

// Shared across tabs. Refresh rotates tokens within a session, login starts a new one.
const SESSION_KEY = "fittrack_session_generation";
export const sessionGeneration = () => localStorage.getItem(SESSION_KEY) ?? "0";
function advanceSession() {
  localStorage.setItem(SESSION_KEY, String(Number(sessionGeneration()) + 1));
}

export function setTokens(access: string, refresh: string): void {
  advanceSession();
  rotateTokens(access, refresh);
}

export function rotateTokens(access: string, refresh: string): void {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens(): void {
  advanceSession();
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken());
}
