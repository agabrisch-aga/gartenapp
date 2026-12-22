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
import { isValidApiKey } from "@/lib/analyse";
import {
  clearStoredApiKey,
  readStoredApiKey,
  writeStoredApiKey,
} from "@/lib/api-key-storage";

export type ApiKeyStorageMode = "session" | "device";

type AIKeyContextValue = {
  apiKey: string;
  storageMode: ApiKeyStorageMode;
  hydrated: boolean;
  storageError: string | null;
  setApiKey: (key: string) => void;
  setStorageMode: (mode: ApiKeyStorageMode) => void;
  clearApiKey: () => void;
};

const AIKeyContext = createContext<AIKeyContextValue | null>(null);

const READ_ERROR = "Der gespeicherte Key konnte nicht gelesen werden. Du kannst ihn trotzdem nur für diese Sitzung eingeben.";
const WRITE_ERROR = "Der Key konnte nicht dauerhaft gespeichert werden. Er bleibt nur für diese Sitzung verfügbar.";
const REMOVE_ERROR = "Der gespeicherte Key konnte nicht entfernt werden. Bitte lösche die Website-Daten für diese App in deinem Browser.";

export function AIKeyProvider({ children }: { children: ReactNode }) {
  const [apiKey, setApiKeyState] = useState("");
  const [storageMode, setStorageModeState] = useState<ApiKeyStorageMode>("session");
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const storedKey = readStoredApiKey(window.localStorage);
        if (storedKey && isValidApiKey(storedKey)) {
          setApiKeyState(storedKey);
          setStorageModeState("device");
        } else if (storedKey) {
          clearStoredApiKey(window.localStorage);
        }
      } catch {
        setStorageError(READ_ERROR);
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, []);

  const setApiKey = useCallback(
    (key: string) => {
      setApiKeyState(key);
      if (storageMode !== "device") {
        return;
      }

      try {
        writeStoredApiKey(window.localStorage, key);
        setStorageError(null);
      } catch {
        setStorageModeState("session");
        setStorageError(WRITE_ERROR);
      }
    },
    [storageMode],
  );

  const setStorageMode = useCallback(
    (mode: ApiKeyStorageMode) => {
      if (mode === "session") {
        setStorageModeState("session");
        try {
          clearStoredApiKey(window.localStorage);
          setStorageError(null);
        } catch {
          setStorageError(REMOVE_ERROR);
        }
        return;
      }

      if (!apiKey.trim()) {
        setStorageModeState("device");
        setStorageError(null);
        return;
      }

      try {
        writeStoredApiKey(window.localStorage, apiKey);
        setStorageModeState("device");
        setStorageError(null);
      } catch {
        setStorageModeState("session");
        setStorageError(WRITE_ERROR);
      }
    },
    [apiKey],
  );

  const clearApiKey = useCallback(() => {
    setApiKeyState("");
    setStorageModeState("session");
    try {
      clearStoredApiKey(window.localStorage);
      setStorageError(null);
    } catch {
      setStorageError(REMOVE_ERROR);
    }
  }, []);

  const value = useMemo(
    () => ({
      apiKey,
      storageMode,
      hydrated,
      storageError,
      setApiKey,
      setStorageMode,
      clearApiKey,
    }),
    [apiKey, storageMode, hydrated, storageError, setApiKey, setStorageMode, clearApiKey],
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
