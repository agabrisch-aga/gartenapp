import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export type EncryptedApiKey = {
  ciphertext: string;
  iv: string;
  authTag: string;
  keyVersion: number;
};

function getMasterKey(version: number) {
  if (version !== 1) {
    throw new Error("Unbekannte Version des Verschlüsselungs-Schlüssels.");
  }

  const encoded = process.env.API_KEY_ENCRYPTION_KEY;
  if (!encoded) {
    throw new Error("API_KEY_ENCRYPTION_KEY ist nicht konfiguriert.");
  }

  const key = /^[0-9a-fA-F]{64}$/.test(encoded)
    ? Buffer.from(encoded, "hex")
    : Buffer.from(encoded, "base64url");
  if (key.length !== 32) {
    throw new Error("API_KEY_ENCRYPTION_KEY muss genau 32 Byte lang sein.");
  }
  return key;
}

function additionalData(userId: string, version: number) {
  return Buffer.from(`garten-user:${userId}:key-version:${version}`, "utf8");
}

export function encryptApiKey(userId: string, apiKey: string, version = 1): EncryptedApiKey {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getMasterKey(version), iv);
  cipher.setAAD(additionalData(userId, version));
  const ciphertext = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);

  return {
    ciphertext: ciphertext.toString("base64url"),
    iv: iv.toString("base64url"),
    authTag: cipher.getAuthTag().toString("base64url"),
    keyVersion: version,
  };
}

export function decryptApiKey(userId: string, record: EncryptedApiKey) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getMasterKey(record.keyVersion),
    Buffer.from(record.iv, "base64url"),
  );
  decipher.setAAD(additionalData(userId, record.keyVersion));
  decipher.setAuthTag(Buffer.from(record.authTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(record.ciphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
