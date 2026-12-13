import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { loginRequest, registerRequest } from "../api/auth";
import { SESSION_EXPIRED_EVENT, clearSession, readSession, saveSession } from "../api/session";

const AuthContext = createContext(null);

/** Holds who is logged in and exposes login / register / logout to the whole app. */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSession());

  // The API client announces expired tokens; drop the session so routes redirect to sign in.
  useEffect(() => {
    const onExpired = () => setSession(null);
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await loginRequest(username, password);
    const next = { access: data.access, user: data.user };
    saveSession(next);
    setSession(next);
  }, []);

  // Registering does not sign the user in; they continue to the login page.
  const register = useCallback((details) => registerRequest(details), []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.access),
      isAdmin: Boolean(session?.user?.is_admin),
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider");
  return context;
}
