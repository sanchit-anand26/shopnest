import { createContext, useContext, useEffect, useMemo, useState } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { apiEnabled, attempt, clearToken, setToken } from "../api/client.js";
import { authApi, usersApi } from "../api/services.js";

const AuthContext = createContext(null);

// Demo-only auth: users live in localStorage. Replace with a real backend later.
const ADMIN = { name: "Admin", email: "admin@shopnest.com", password: "admin123", role: "admin" };

export function AuthProvider({ children }) {
  const [users, setUsers] = useLocalStorage("shopnest_users", [ADMIN]);
  const [user, setUser] = useLocalStorage("shopnest_session", null);
  const [apiUsers, setApiUsers] = useState([]);

  // API mode: an expired or rejected token logs the user out.
  useEffect(() => {
    if (!apiEnabled) return;
    const onUnauthorized = () => { clearToken(); setUser(null); };
    window.addEventListener("shopnest:unauthorized", onUnauthorized);
    return () => window.removeEventListener("shopnest:unauthorized", onUnauthorized);
  }, []);

  // API mode: admins get the real customer list from the server.
  useEffect(() => {
    if (!apiEnabled || user?.role !== "admin") return setApiUsers([]);
    attempt(usersApi.list).then((r) => r.ok && setApiUsers(r.data));
  }, [user?.email, user?.role]);

  const startSession = ({ token, user: u }) => {
    setToken(token);
    setUser({ id: u.id, name: u.name, email: u.email, role: u.role });
  };

  const signup = async ({ name, email, password }) => {
    if (apiEnabled) {
      const r = await attempt(() => authApi.signup(name, email, password));
      if (r.ok) startSession(r.data);
      return r.ok ? { ok: true } : r;
    }
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      return { ok: false, error: "An account with this email already exists." };
    const newUser = { name, email, password, role: "user", addresses: [] };
    setUsers((prev) => [...prev, newUser]);
    setUser({ name, email, role: "user" });
    return { ok: true };
  };

  const login = async ({ email, password }) => {
    if (apiEnabled) {
      const r = await attempt(() => authApi.login(email, password));
      if (r.ok) startSession(r.data);
      return r.ok ? { ok: true } : r;
    }
    const found = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!found) return { ok: false, error: "Invalid email or password." };
    setUser({ name: found.name, email: found.email, role: found.role });
    return { ok: true };
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  // Demo-only: a real app would verify a code sent by email before calling this.
  const accountExists = (email) =>
    !apiEnabled && users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());

  const resetPassword = (email, password) => {
    if (apiEnabled) return { ok: false, error: "Password reset is not available with the server yet." };
    if (!accountExists(email)) return { ok: false, error: "No account found with that email." };
    setUsers((prev) =>
      prev.map((u) => (u.email.toLowerCase() === email.trim().toLowerCase() ? { ...u, password } : u))
    );
    return { ok: true };
  };

  const updateProfile = (name) => {
    setUsers((prev) => prev.map((u) => (u.email === user.email ? { ...u, name } : u)));
    setUser((prev) => ({ ...prev, name }));
  };

  const value = useMemo(
    () => ({
      user,
      isAdmin: user?.role === "admin",
      // Public customer info only: never expose passwords.
      users: (apiEnabled ? apiUsers : users).map(({ name, email, role }) => ({ name, email, role })),
      signup, login, logout, updateProfile, accountExists, resetPassword,
    }),
    [user, users, apiUsers]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
