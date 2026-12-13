"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, tokenStore } from "@/lib/api";

const AuthContext = createContext(null);

/**
 * One session for the whole site. It is either a team account (users collection: staff / admin /
 * superadmin → /api/auth/*) or a shopper (customers collection, role "customer" → /api/customer/*).
 */
const base = (u) => (u?.role === "customer" ? "/customer" : "/auth");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Hydrate from localStorage, then confirm with the API (catches blocked / deleted accounts).
  useEffect(() => {
    const cached = tokenStore.user;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cached && tokenStore.access) setUser(cached);
    if (!tokenStore.access) {
      setReady(true);
      return;
    }
    api(`${base(cached)}/me`)
      .then((res) => {
        setUser(res.data.user);
        tokenStore.save({ user: res.data.user });
      })
      .catch(() => {
        tokenStore.clear();
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("mstore:logout", onLogout);
    return () => window.removeEventListener("mstore:logout", onLogout);
  }, []);

  const start = useCallback((res) => {
    tokenStore.clear();
    tokenStore.save(res.data);
    setUser(res.data.user);
    return res;
  }, []);

  /** Team sign-in (staff / admin / super admin). */
  const login = useCallback(async (email, password) => start(await api("/auth/login", { method: "POST", body: { email, password } })), [start]);

  /** Team "request access" — creates a pending account, no session. */
  const register = useCallback(async (payload) => api("/auth/register", { method: "POST", body: payload }), []);

  /** Shopper sign-in / sign-up — sign-up starts a session straight away. */
  const customerLogin = useCallback(async (email, password) => start(await api("/customer/login", { method: "POST", body: { email, password } })), [start]);
  const customerRegister = useCallback(async (payload) => start(await api("/customer/register", { method: "POST", body: payload })), [start]);

  const logout = useCallback(async () => {
    try { await api(`${base(tokenStore.user)}/logout`, { method: "POST" }); } catch { /* token may already be invalid */ }
    tokenStore.clear();
    setUser(null);
  }, []);

  const updateUser = useCallback((u, tokens) => {
    tokenStore.save({ ...(tokens || {}), user: u });
    setUser(u);
  }, []);

  const value = useMemo(() => {
    const role = user?.role;
    return {
      user, ready, login, register, customerLogin, customerRegister, logout, updateUser,
      isCustomer: role === "customer",
      isTeam: !!role && role !== "customer",
      isAdmin: role === "admin" || role === "superadmin",
      isSuperAdmin: role === "superadmin",
    };
  }, [user, ready, login, register, customerLogin, customerRegister, logout, updateUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};
