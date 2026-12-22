import { describe, expect, it, vi } from "vitest";
import {
  API_KEY_STORAGE_KEY,
  clearStoredApiKey,
  readStoredApiKey,
  writeStoredApiKey,
} from "./api-key-storage";

function createStorage(initialValue: string | null = null) {
  let value = initialValue;
  return {
    getItem: vi.fn(() => value),
    setItem: vi.fn((_key: string, nextValue: string) => {
      value = nextValue;
    }),
    removeItem: vi.fn(() => {
      value = null;
    }),
    readValue: () => value,
  };
}

describe("api-key-storage", () => {
  it("liest einen vorhandenen Key oder einen leeren String", () => {
    expect(readStoredApiKey(createStorage("stored-test-key"))).toBe("stored-test-key");
    expect(readStoredApiKey(createStorage())).toBe("");
  });

  it("speichert einen getrimmten Key unter dem versionierten Schlüssel", () => {
    const storage = createStorage();
    writeStoredApiKey(storage, "  stored-test-key  ");

    expect(storage.setItem).toHaveBeenCalledWith(API_KEY_STORAGE_KEY, "stored-test-key");
    expect(storage.readValue()).toBe("stored-test-key");
  });

  it("entfernt den gespeicherten Key bei leerer Eingabe und beim Löschen", () => {
    const storage = createStorage("stored-test-key");
    writeStoredApiKey(storage, "   ");
    expect(storage.removeItem).toHaveBeenCalledWith(API_KEY_STORAGE_KEY);
    expect(storage.readValue()).toBeNull();

    storage.setItem(API_KEY_STORAGE_KEY, "stored-test-key");
    clearStoredApiKey(storage);
    expect(storage.readValue()).toBeNull();
  });

  it("gibt Speicherfehler an die Oberfläche weiter", () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error("blocked");
      }),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };

    expect(() => readStoredApiKey(storage)).toThrow("blocked");
  });
});
