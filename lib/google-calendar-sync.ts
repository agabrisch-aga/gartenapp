import type { Reminder } from "@/types";
import { GoogleCalendarError } from "./google-calendar-api";

export type GoogleSyncEntry = {
  reminderId: string;
  googleEventId: string;
  calendarId: string;
};

export type GoogleSyncReminder = Pick<Reminder, "id" | "title" | "date" | "type" | "done" | "priority">;

export type GoogleSyncApi = {
  upsert: (calendarId: string, reminder: GoogleSyncReminder) => Promise<{ eventId: string; result: "created" | "updated" }>;
  delete: (calendarId: string, eventId: string) => Promise<void>;
};

export async function runGoogleCalendarSync({
  reminders,
  entries,
  calendarId,
  api,
  onUpsert,
  onDelete,
}: {
  reminders: GoogleSyncReminder[];
  entries: GoogleSyncEntry[];
  calendarId: string;
  api: GoogleSyncApi;
  onUpsert: (reminderId: string, eventId: string, calendarId: string) => Promise<void>;
  onDelete: (reminderId: string) => Promise<void>;
}) {
  const counts = { created: 0, updated: 0, deleted: 0, failed: 0 };
  const reminderIds = new Set(reminders.map((reminder) => reminder.id));

  for (const entry of entries) {
    if (reminderIds.has(entry.reminderId)) {
      continue;
    }
    try {
      await api.delete(entry.calendarId, entry.googleEventId);
      await onDelete(entry.reminderId);
      counts.deleted += 1;
    } catch (error) {
      if (error instanceof GoogleCalendarError && error.status === 401) {
        throw error;
      }
      counts.failed += 1;
    }
  }

  for (const reminder of reminders) {
    try {
      const result = await api.upsert(calendarId, reminder);
      await onUpsert(reminder.id, result.eventId, calendarId);
      if (result.result === "created") {
        counts.created += 1;
      } else {
        counts.updated += 1;
      }
    } catch (error) {
      if (error instanceof GoogleCalendarError && error.status === 401) {
        throw error;
      }
      counts.failed += 1;
    }
  }

  return counts;
}
