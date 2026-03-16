"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { authApi } from "./api";

interface AuthUser {
  id: number;
  email: string;
  created_at: string;
  first_name?: string | null;
  last_name?: string | null;
  city?: string | null;
  district?: string | null;
  neighborhood?: string | null;
  is_admin?: boolean;
}

interface RegisterExtra {
  first_name?: string;
  last_name?: string;
  city?: string;
  district?: string;
  neighborhood?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, extra?: RegisterExtra) => Promise<void>;
  logout: () => void;
  updateUser: (data: RegisterExtra) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = async () => {
    const me = await authApi.me();
    setUser(me);
    return me;
  };

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      fetchMe()
        .catch(() => localStorage.removeItem("access_token"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    localStorage.setItem("access_token", data.access_token);
    await fetchMe();
  };

  const register = async (email: string, password: string, extra?: RegisterExtra) => {
    await authApi.register(email, password, extra);
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    setUser(null);
  };

  const updateUser = async (data: RegisterExtra) => {
    await authApi.updateMe(data);
    await fetchMe();
  };

  const refreshUser = async () => {
    await fetchMe();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
