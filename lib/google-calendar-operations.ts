import { eq } from "drizzle-orm";
import { reminders } from "@/db/schema";
import { AuthError } from "./auth-error";
import { getDb } from "./db";
import {
  GoogleCalendarError,
  deleteGoogleCalendarEvent,
  upsertGoogleCalendarEvent,
} from "./google-calendar-api";
import {
  getGoogleCalendarAccessToken,
  listGoogleCalendarSyncEntries,
  markGoogleCalendarSynced,
  deleteGoogleCalendarSyncEntry,
  upsertGoogleCalendarSyncEntry,
} from "./google-calendar-store";
import {
  runGoogleCalendarSync,
  type GoogleSyncEntry,
} from "./google-calendar-sync";

export async function deleteGoogleSyncEntriesRemotely(
  accessToken: string,
  entries: GoogleSyncEntry[],
) {
  let failed = 0;
  for (const entry of entries) {
    try {
      await deleteGoogleCalendarEvent(accessToken, entry.calendarId, entry.googleEventId);
    } catch (error) {
      if (error instanceof GoogleCalendarError && error.status === 401) {
        throw error;
      }
      failed += 1;
    }
  }
  return failed;
}

export async function syncGoogleCalendarForGarden(userId: string, gardenId: string) {
  const { accessToken, connection } = await getGoogleCalendarAccessToken(userId);
  if (!connection.calendarId) {
    throw new AuthError(400, "Bitte wähle zuerst einen Google-Kalender aus.");
  }
  const calendarId = connection.calendarId;
  const [reminderRows, entries] = await Promise.all([
    getDb().select().from(reminders).where(eq(reminders.gardenId, gardenId)),
    listGoogleCalendarSyncEntries(userId),
  ]);
  const counts = await runGoogleCalendarSync({
    reminders: reminderRows,
    entries,
    calendarId,
    api: {
      upsert: (targetCalendarId, reminder) => upsertGoogleCalendarEvent(accessToken, targetCalendarId, reminder),
      delete: (targetCalendarId, eventId) => deleteGoogleCalendarEvent(accessToken, targetCalendarId, eventId),
    },
    onUpsert: (reminderId, eventId, targetCalendarId) => upsertGoogleCalendarSyncEntry(
      userId,
      reminderId,
      eventId,
      targetCalendarId,
    ),
    onDelete: (reminderId) => deleteGoogleCalendarSyncEntry(userId, reminderId),
  });
  await markGoogleCalendarSynced(userId);
  return counts;
}
