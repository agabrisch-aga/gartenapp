import { and, eq } from "drizzle-orm";
import { googleCalendarConnections, googleCalendarSyncEntries } from "@/db/schema";
import { AuthError } from "@/lib/auth-error";
import { getDb } from "@/lib/db";
import { decryptApiKey, encryptApiKey } from "@/lib/secret-encryption";
import {
  GOOGLE_CALENDAR_SCOPES,
  getGoogleOAuthConfig,
  isGoogleCalendarConfigured,
  refreshGoogleAccessToken,
} from "./google-calendar-api";

export async function getGoogleCalendarConnection(userId: string) {
  const [connection] = await getDb()
    .select()
    .from(googleCalendarConnections)
    .where(eq(googleCalendarConnections.userId, userId))
    .limit(1);
  return connection ?? null;
}

export async function getGoogleCalendarStatus(userId: string) {
  const [connection, entries] = await Promise.all([
    getGoogleCalendarConnection(userId),
    listGoogleCalendarSyncEntries(userId),
  ]);
  return {
    configured: isGoogleCalendarConfigured(),
    connected: Boolean(connection),
    calendarId: connection?.calendarId ?? null,
    calendarSummary: connection?.calendarSummary ?? null,
    lastSyncAt: connection?.lastSyncAt ?? null,
    syncCount: entries.length,
  };
}

export async function saveGoogleCalendarConnection(userId: string, refreshToken: string, scope?: string) {
  const encrypted = encryptApiKey(userId, refreshToken);
  await getDb()
    .insert(googleCalendarConnections)
    .values({
      userId,
      refreshCiphertext: encrypted.ciphertext,
      refreshIv: encrypted.iv,
      refreshAuthTag: encrypted.authTag,
      keyVersion: encrypted.keyVersion,
      scope: scope || GOOGLE_CALENDAR_SCOPES.join(" "),
    })
    .onConflictDoUpdate({
      target: googleCalendarConnections.userId,
      set: {
        refreshCiphertext: encrypted.ciphertext,
        refreshIv: encrypted.iv,
        refreshAuthTag: encrypted.authTag,
        keyVersion: encrypted.keyVersion,
        scope: scope || GOOGLE_CALENDAR_SCOPES.join(" "),
        updatedAt: new Date().toISOString(),
      },
    });
}

export async function getGoogleCalendarAccessToken(userId: string) {
  const connection = await getGoogleCalendarConnection(userId);
  if (!connection) {
    throw new AuthError(400, "Bitte verbinde zuerst dein Google-Konto.");
  }
  const refreshToken = decryptApiKey(userId, {
    ciphertext: connection.refreshCiphertext,
    iv: connection.refreshIv,
    authTag: connection.refreshAuthTag,
    keyVersion: connection.keyVersion,
  });
  const accessToken = await refreshGoogleAccessToken(getGoogleOAuthConfig(), refreshToken);
  return { accessToken, connection };
}

export async function listGoogleCalendarSyncEntries(userId: string) {
  return getDb()
    .select({
      reminderId: googleCalendarSyncEntries.reminderId,
      googleEventId: googleCalendarSyncEntries.googleEventId,
      calendarId: googleCalendarSyncEntries.calendarId,
    })
    .from(googleCalendarSyncEntries)
    .where(eq(googleCalendarSyncEntries.userId, userId));
}

export async function upsertGoogleCalendarSyncEntry(
  userId: string,
  reminderId: string,
  googleEventId: string,
  calendarId: string,
) {
  await getDb()
    .insert(googleCalendarSyncEntries)
    .values({ userId, reminderId, googleEventId, calendarId })
    .onConflictDoUpdate({
      target: googleCalendarSyncEntries.reminderId,
      set: {
        userId,
        googleEventId,
        calendarId,
        updatedAt: new Date().toISOString(),
      },
    });
}

export async function deleteGoogleCalendarSyncEntry(userId: string, reminderId: string) {
  await getDb()
    .delete(googleCalendarSyncEntries)
    .where(and(
      eq(googleCalendarSyncEntries.userId, userId),
      eq(googleCalendarSyncEntries.reminderId, reminderId),
    ));
}

export async function markGoogleCalendarSynced(userId: string) {
  await getDb()
    .update(googleCalendarConnections)
    .set({ lastSyncAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
    .where(eq(googleCalendarConnections.userId, userId));
}

export async function updateGoogleCalendarSelection(
  userId: string,
  calendarId: string,
  calendarSummary: string,
  resetEntries: boolean,
) {
  await getDb().transaction(async (transaction) => {
    if (resetEntries) {
      await transaction.delete(googleCalendarSyncEntries).where(eq(googleCalendarSyncEntries.userId, userId));
    }
    await transaction
      .update(googleCalendarConnections)
      .set({ calendarId, calendarSummary, updatedAt: new Date().toISOString() })
      .where(eq(googleCalendarConnections.userId, userId));
  });
}

export async function deleteGoogleCalendarConnection(userId: string) {
  await getDb().transaction(async (transaction) => {
    await transaction.delete(googleCalendarSyncEntries).where(eq(googleCalendarSyncEntries.userId, userId));
    await transaction.delete(googleCalendarConnections).where(eq(googleCalendarConnections.userId, userId));
  });
}
