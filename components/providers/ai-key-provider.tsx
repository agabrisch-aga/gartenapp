"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth, type ApiKeyStatus } from "@/components/providers/auth-provider";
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

async function getApiKeyStatus(response: Response) {
  const data = (await response.json().catch(() => null)) as ApiKeyStatus | null;
  if (typeof data?.configured !== "boolean") {
    throw new Error("Der Server hat den API-Key-Status nicht bestätigt.");
  }
  return data;
}

export function AIKeyProvider({ children }: { children: ReactNode }) {
  const { user, apiKey, loading, updateApiKeyStatus } = useAuth();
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
        const status = await getApiKeyStatus(response);
        if (!status.configured) {
          throw new Error("Der Server hat das Speichern des API-Keys nicht bestätigt.");
        }
        updateApiKeyStatus(status);
      } catch (error) {
        setStorageError(error instanceof Error ? error.message : "Der API-Key konnte nicht gespeichert werden.");
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [updateApiKeyStatus],
  );

  const clearApiKey = useCallback(async () => {
    setSaving(true);
    setStorageError(null);
    try {
      const response = await fetch("/api/user/api-key", { method: "DELETE" });
      if (!response.ok) {
        throw await getError(response, "Der API-Key konnte nicht gelöscht werden.");
      }
      const status = await getApiKeyStatus(response);
      if (status.configured) {
        throw new Error("Der Server hat das Löschen des API-Keys nicht bestätigt.");
      }
      updateApiKeyStatus(status);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Der API-Key konnte nicht gelöscht werden.");
      throw error;
    } finally {
      setSaving(false);
    }
  }, [updateApiKeyStatus]);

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
