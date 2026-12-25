import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  GoogleCalendarError,
  createGoogleAuthorizationUrl,
  createGoogleCalendarEventPayload,
  createGooglePkcePair,
  deleteGoogleCalendarEvent,
  googleEventIdForReminder,
  listGoogleCalendars,
  normalizeGoogleCalendarError,
  upsertGoogleCalendarEvent,
} from "./google-calendar-api";

const reminder = {
  id: "123e4567-e89b-42d3-a456-426614174000",
  title: "Tomaten gießen",
  date: "2028-02-28",
  type: "giessen",
  done: false,
  priority: "hoch",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Google Calendar API", () => {
  it("erstellt eine OAuth-URL mit PKCE und Offline-Zugriff", () => {
    const { verifier, challenge } = createGooglePkcePair();
    expect(challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));

    const url = new URL(createGoogleAuthorizationUrl({
      clientId: "client-id",
      clientSecret: "client-secret",
      redirectUri: "https://garten.example/api/google-calendar/callback",
    }, "state-value", challenge));
    expect(url.searchParams.get("client_id")).toBe("client-id");
    expect(url.searchParams.get("redirect_uri")).toBe("https://garten.example/api/google-calendar/callback");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("prompt")).toBe("consent");
    expect(url.searchParams.get("state")).toBe("state-value");
    expect(url.searchParams.get("code_challenge")).toBe(challenge);
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("scope")).toContain("calendar.readonly");
    expect(url.searchParams.get("scope")).toContain("calendar.events");
  });

  it("erzeugt stabile Event-IDs und ganztägige Termine mit exklusivem Enddatum", () => {
    expect(googleEventIdForReminder(reminder.id)).toBe("123e4567e89b42d3a456426614174000");
    expect(googleEventIdForReminder(reminder.id)).toBe(googleEventIdForReminder(reminder.id));
    expect(() => googleEventIdForReminder("ungueltig")).toThrow();

    const payload = createGoogleCalendarEventPayload({ ...reminder, done: true });
    expect(payload.start).toEqual({ date: "2028-02-28" });
    expect(payload.end).toEqual({ date: "2028-02-29" });
    expect(payload.summary).toBe("✓ [Garten] Tomaten gießen");
    expect(payload.description).toContain("Status: Erledigt");
    expect(payload.extendedProperties.private.gartenappReminderId).toBe(reminder.id);
    expect(() => createGoogleCalendarEventPayload({ ...reminder, date: "2026-02-30" })).toThrow();
  });

  it("aktualisiert vorhandene Events und legt fehlende mit derselben ID an", async () => {
    const existingFetch = vi.fn().mockResolvedValue(jsonResponse({ id: "event" }));
    const existing = await upsertGoogleCalendarEvent("token", "calendar", reminder, existingFetch);
    expect(existing.result).toBe("updated");
    expect(existingFetch).toHaveBeenCalledTimes(1);
    expect(existingFetch.mock.calls[0][1]?.method).toBe("PATCH");

    const createFetch = vi.fn()
      .mockResolvedValueOnce(jsonResponse({}, 404))
      .mockResolvedValueOnce(jsonResponse({ id: "event" }));
    const created = await upsertGoogleCalendarEvent("token", "calendar", reminder, createFetch);
    expect(created.result).toBe("created");
    expect(createFetch).toHaveBeenCalledTimes(2);
    expect(createFetch.mock.calls[1][1]?.method).toBe("POST");
    expect(JSON.parse(String(createFetch.mock.calls[1][1]?.body)).id).toBe(googleEventIdForReminder(reminder.id));
  });

  it("behandelt einen Einfüge-Konflikt durch eine Aktualisierung", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({}, 404))
      .mockResolvedValueOnce(jsonResponse({}, 409))
      .mockResolvedValueOnce(jsonResponse({ id: "event" }));
    const result = await upsertGoogleCalendarEvent("token", "calendar", reminder, fetchMock);

    expect(result.result).toBe("updated");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("lädt Kalenderlisten seitenweise und akzeptiert bereits gelöschte Events", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ items: [{ id: "one", summary: "Eins" }], nextPageToken: "next" }))
      .mockResolvedValueOnce(jsonResponse({ items: [{ id: "two", summary: "Zwei", accessRole: "writer" }] }));
    const calendars = await listGoogleCalendars("token", fetchMock);
    expect(calendars.map((calendar) => calendar.id)).toEqual(["one", "two"]);
    expect(String(fetchMock.mock.calls[1][0])).toContain("pageToken=next");

    const deleteFetch = vi.fn().mockResolvedValue(jsonResponse({}, 404));
    await expect(deleteGoogleCalendarEvent("token", "calendar", "event", deleteFetch)).resolves.toBeUndefined();
  });

  it("übersetzt Google-Fehler in verständliche Auth-Fehler", () => {
    expect(normalizeGoogleCalendarError(new GoogleCalendarError(401))).toMatchObject({ status: 401 });
    expect(normalizeGoogleCalendarError(new GoogleCalendarError(403))).toMatchObject({ status: 403 });
    expect(normalizeGoogleCalendarError(new GoogleCalendarError(500))).toMatchObject({ status: 502 });
  });
});
