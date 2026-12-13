/** Persists the logged-in session (access token + user) in localStorage. */
export const SESSION_KEY = "doorlist.session";
export const SESSION_EXPIRED_EVENT = "doorlist:session-expired";

export function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // corrupted or unavailable storage: behave as logged out
  }
}

export function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
