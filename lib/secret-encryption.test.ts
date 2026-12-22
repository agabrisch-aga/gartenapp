import { afterEach, describe, expect, it } from "vitest";
import { decryptApiKey, encryptApiKey } from "./secret-encryption";

const originalKey = process.env.API_KEY_ENCRYPTION_KEY;

afterEach(() => {
  if (originalKey === undefined) {
    delete process.env.API_KEY_ENCRYPTION_KEY;
  } else {
    process.env.API_KEY_ENCRYPTION_KEY = originalKey;
  }
});

describe("secret-encryption", () => {
  it("verschlüsselt und entschlüsselt einen Key nur für denselben Benutzer", () => {
    process.env.API_KEY_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64url");
    const encrypted = encryptApiKey("user-1", "mistral-test-key");

    expect(encrypted.ciphertext).not.toContain("mistral-test-key");
    expect(decryptApiKey("user-1", encrypted)).toBe("mistral-test-key");
    expect(() => decryptApiKey("user-2", encrypted)).toThrow();
    expect(encryptApiKey("user-1", "mistral-test-key").iv).not.toBe(encrypted.iv);
  });

  it("erkennt manipulierte Chiffretexte und fehlende Konfiguration", () => {
    process.env.API_KEY_ENCRYPTION_KEY = Buffer.alloc(32, 8).toString("base64url");
    const encrypted = encryptApiKey("user-1", "mistral-test-key");
    const manipulated = { ...encrypted, authTag: Buffer.alloc(16).toString("base64url") };
    expect(() => decryptApiKey("user-1", manipulated)).toThrow();

    delete process.env.API_KEY_ENCRYPTION_KEY;
    expect(() => encryptApiKey("user-1", "mistral-test-key")).toThrow("nicht konfiguriert");
    process.env.API_KEY_ENCRYPTION_KEY = "zu-kurz";
    expect(() => encryptApiKey("user-1", "mistral-test-key")).toThrow("32 Byte");
  });
});
