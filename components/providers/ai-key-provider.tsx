"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type AIKeyContextValue = {
  apiKey: string;
  setApiKey: (key: string) => void;
  clearApiKey: () => void;
};

const AIKeyContext = createContext<AIKeyContextValue | null>(null);

export function AIKeyProvider({ children }: { children: ReactNode }) {
  const [apiKey, setApiKey] = useState("");
  const value = useMemo(
    () => ({ apiKey, setApiKey, clearApiKey: () => setApiKey("") }),
    [apiKey],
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
