import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { apiRequest } from "../utils/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Keep JWT strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [lang, setLangState] = useState("en");

  const setLang = useCallback(
    async (nextLang) => {
      const normalized = nextLang === "ur" ? "ur" : "en";
      setLangState(normalized);
      if (token) {
        try {
          const data = await apiRequest("/auth/preferences", {
            method: "PATCH",
            token,
            body: { language: normalized },
          });
          if (data?.user) setUser(data.user);
        } catch {
          // Local language toggle remains responsive even if network is transient
        }
      }
    },
    [token]
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const login = useCallback(async (email, password) => {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(data.token);
    setUser(data.user);
    if (data.user?.language) setLangState(data.user.language);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: payload,
    });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    if (!token) return null;
    const data = await apiRequest("/auth/me", { token });
    if (data?.user) {
      setUser(data.user);
      return data.user;
    }
    return null;
  }, [token]);

  const updateWalletBalanceLocal = useCallback((balance) => {
    setUser((prev) => (prev ? { ...prev, walletBalance: balance } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        lang,
        setLang,
        login,
        register,
        logout,
        refreshMe,
        updateWalletBalanceLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
