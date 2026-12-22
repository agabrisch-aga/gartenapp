import { eq } from "drizzle-orm";
import { userSecrets } from "@/db/schema";
import { AuthError } from "@/lib/auth-error";
import { getDb } from "@/lib/db";
import { decryptApiKey, encryptApiKey } from "@/lib/secret-encryption";

export async function getUserSecretStatus(userId: string) {
  const [record] = await getDb()
    .select({
      updatedAt: userSecrets.updatedAt,
      keyVersion: userSecrets.keyVersion,
    })
    .from(userSecrets)
    .where(eq(userSecrets.userId, userId))
    .limit(1);

  return record
    ? { configured: true, updatedAt: record.updatedAt, keyVersion: record.keyVersion }
    : { configured: false };
}

export async function saveUserApiKey(userId: string, apiKey: string) {
  const encrypted = encryptApiKey(userId, apiKey);
  await getDb()
    .insert(userSecrets)
    .values({ userId, ...encrypted })
    .onConflictDoUpdate({
      target: userSecrets.userId,
      set: {
        ...encrypted,
        updatedAt: new Date().toISOString(),
      },
    });
}

export async function getDecryptedUserApiKey(userId: string) {
  const [record] = await getDb()
    .select()
    .from(userSecrets)
    .where(eq(userSecrets.userId, userId))
    .limit(1);

  if (!record) {
    throw new AuthError(400, "Bitte hinterlege zuerst deinen Mistral-API-Key im Konto.");
  }
  return decryptApiKey(userId, record);
}

export async function deleteUserApiKey(userId: string) {
  await getDb().delete(userSecrets).where(eq(userSecrets.userId, userId));
}
