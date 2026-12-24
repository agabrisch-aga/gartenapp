"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { GardenGrid } from "@/lib/garden-grid";

export type AuthUser = { id: string; email: string; displayName: string };
export type AuthGarden = GardenGrid & {
  id: string;
  name: string;
  locationLabel: string | null;
  locationLat: number | null;
  locationLon: number | null;
};
export type ApiKeyStatus = {
  configured: boolean;
  updatedAt?: string;
  keyVersion?: number;
};

type AuthContextValue = {
  user: AuthUser | null;
  garden: AuthGarden | null;
  apiKey: ApiKeyStatus;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  updateApiKeyStatus: (status: ApiKeyStatus) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; displayName: string; gardenName: string }) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function responseError(response: Response, fallback: string) {
  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  return new Error(data?.error ?? fallback);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [garden, setGarden] = useState<AuthGarden | null>(null);
  const [apiKey, setApiKey] = useState<ApiKeyStatus>({ configured: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clear = useCallback(() => {
    setUser(null);
    setGarden(null);
    setApiKey({ configured: false });
  }, []);

  const updateApiKeyStatus = useCallback((status: ApiKeyStatus) => {
    setApiKey(status);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 401) {
        clear();
        setError(null);
        return;
      }
      if (!response.ok) {
        throw await responseError(response, "Die Anmeldung konnte nicht geprüft werden.");
      }
      const data = (await response.json()) as {
        user: AuthUser;
        garden: AuthGarden;
        apiKey: ApiKeyStatus;
      };
      setError(null);
      setUser(data.user);
      setGarden(data.garden);
      setApiKey(data.apiKey);
    } catch (caught) {
      clear();
      setError(caught instanceof Error ? caught.message : "Die Anmeldung konnte nicht geprüft werden.");
    } finally {
      setLoading(false);
    }
  }, [clear]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timeout);
  }, [refresh]);

  const authenticate = useCallback(
    async (url: string, body: unknown, fallback: string) => {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        throw await responseError(response, fallback);
      }
      await refresh();
    },
    [refresh],
  );

  const login = useCallback(
    (email: string, password: string) => authenticate("/api/auth/login", { email, password }, "Die Anmeldung ist fehlgeschlagen."),
    [authenticate],
  );
  const register = useCallback(
    (data: { email: string; password: string; displayName: string; gardenName: string }) =>
      authenticate("/api/auth/register", data, "Die Registrierung ist fehlgeschlagen."),
    [authenticate],
  );
  const logout = useCallback(async () => {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (!response.ok) {
      throw await responseError(response, "Die Abmeldung ist fehlgeschlagen.");
    }
    clear();
  }, [clear]);

  const value = useMemo(
    () => ({ user, garden, apiKey, loading, error, refresh, updateApiKeyStatus, login, register, logout }),
    [user, garden, apiKey, loading, error, refresh, updateApiKeyStatus, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth muss innerhalb von AuthProvider verwendet werden.");
  }
  return context;
}
