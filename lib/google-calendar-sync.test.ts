import { describe, expect, it, vi } from "vitest";
import { GoogleCalendarError } from "./google-calendar-api";
import { runGoogleCalendarSync } from "./google-calendar-sync";

const reminders = [
  { id: "reminder-1", title: "Gießen", date: "2026-05-01", type: "giessen", done: false, priority: "normal" },
  { id: "reminder-2", title: "Ernte", date: "2026-08-01", type: "ernte", done: true, priority: "hoch" },
];

describe("runGoogleCalendarSync", () => {
  it("erstellt und aktualisiert Termine und räumt verwaiste Verknüpfungen ab", async () => {
    const api = {
      upsert: vi.fn()
        .mockResolvedValueOnce({ eventId: "event-1", result: "created" })
        .mockResolvedValueOnce({ eventId: "event-2", result: "updated" }),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const onUpsert = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const result = await runGoogleCalendarSync({
      reminders,
      entries: [
        { reminderId: "reminder-1", googleEventId: "event-1", calendarId: "calendar" },
        { reminderId: "deleted-reminder", googleEventId: "old-event", calendarId: "old-calendar" },
      ],
      calendarId: "calendar",
      api,
      onUpsert,
      onDelete,
    });

    expect(result).toEqual({ created: 1, updated: 1, deleted: 1, failed: 0 });
    expect(api.delete).toHaveBeenCalledWith("old-calendar", "old-event");
    expect(onDelete).toHaveBeenCalledWith("deleted-reminder");
    expect(onUpsert).toHaveBeenCalledTimes(2);
  });

  it("zählt einzelne Fehler und verarbeitet die übrigen Erinnerungen weiter", async () => {
    const api = {
      upsert: vi.fn()
        .mockRejectedValueOnce(new GoogleCalendarError(500))
        .mockResolvedValueOnce({ eventId: "event-2", result: "updated" }),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const result = await runGoogleCalendarSync({
      reminders,
      entries: [],
      calendarId: "calendar",
      api,
      onUpsert: vi.fn().mockResolvedValue(undefined),
      onDelete: vi.fn().mockResolvedValue(undefined),
    });

    expect(result).toEqual({ created: 0, updated: 1, deleted: 0, failed: 1 });
    expect(api.upsert).toHaveBeenCalledTimes(2);
  });

  it("bricht bei einem abgelaufenen Google-Zugang ab", async () => {
    const api = {
      upsert: vi.fn().mockRejectedValue(new GoogleCalendarError(401)),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    await expect(runGoogleCalendarSync({
      reminders,
      entries: [],
      calendarId: "calendar",
      api,
      onUpsert: vi.fn().mockResolvedValue(undefined),
      onDelete: vi.fn().mockResolvedValue(undefined),
    })).rejects.toMatchObject({ status: 401 });
  });
});
