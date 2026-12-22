"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { isValidApiKey } from "@/lib/analyse";

type AIKeyContextValue = {
  hasApiKey: boolean;
  hydrated: boolean;
  saving: boolean;
  storageError: string | null;
  saveApiKey: (key: string) => Promise<void>;
  clearApiKey: () => Promise<void>;
};

const AIKeyContext = createContext<AIKeyContextValue | null>(null);

async function getError(response: Response, fallback: string) {
  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  return new Error(data?.error ?? fallback);
}

export function AIKeyProvider({ children }: { children: ReactNode }) {
  const { user, apiKey, loading, refresh } = useAuth();
  const [saving, setSaving] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const saveApiKey = useCallback(
    async (key: string) => {
      if (!isValidApiKey(key)) {
        throw new Error("Bitte einen gültigen Mistral-API-Key eingeben.");
      }
      setSaving(true);
      setStorageError(null);
      try {
        const response = await fetch("/api/user/api-key", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: key.trim() }),
        });
        if (!response.ok) {
          throw await getError(response, "Der API-Key konnte nicht gespeichert werden.");
        }
        await refresh();
      } catch (error) {
        setStorageError(error instanceof Error ? error.message : "Der API-Key konnte nicht gespeichert werden.");
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const clearApiKey = useCallback(async () => {
    setSaving(true);
    setStorageError(null);
    try {
      const response = await fetch("/api/user/api-key", { method: "DELETE" });
      if (!response.ok) {
        throw await getError(response, "Der API-Key konnte nicht gelöscht werden.");
      }
      await refresh();
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Der API-Key konnte nicht gelöscht werden.");
      throw error;
    } finally {
      setSaving(false);
    }
  }, [refresh]);

  const value = useMemo(
    () => ({
      hasApiKey: Boolean(user && apiKey.configured),
      hydrated: !loading,
      saving,
      storageError,
      saveApiKey,
      clearApiKey,
    }),
    [user, apiKey.configured, loading, saving, storageError, saveApiKey, clearApiKey],
  );
  return <AIKeyContext.Provider value={value}>{children}</AIKeyContext.Provider>;
}

export function useAIKey() {
  const context = useContext(AIKeyContext);
  if (!context) {
    throw new Error("useAIKey muss innerhalb von AIKeyProvider verwendet werden.");
  }
  return context;
}
