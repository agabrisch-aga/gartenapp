import { createHash, randomBytes } from "node:crypto";
import type { GoogleCalendarListEntry, Reminder } from "@/types";
import { AuthError } from "./auth-error";

export const GOOGLE_CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.events",
] as const;
export const GOOGLE_OAUTH_STATE_COOKIE = "garten_google_oauth_state";
export const GOOGLE_OAUTH_VERIFIER_COOKIE = "garten_google_oauth_verifier";

const AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API_ROOT = "https://www.googleapis.com/calendar/v3";

type FetchLike = typeof fetch;
type GoogleOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};
type GoogleTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  scope?: string;
  expires_in?: number;
};

export class GoogleCalendarError extends Error {
  constructor(public status: number) {
    super(status === 0 ? "Google Calendar ist nicht erreichbar." : `Google Calendar Anfrage fehlgeschlagen (${status}).`);
    this.name = "GoogleCalendarError";
  }
}

export function isGoogleCalendarConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID
    && process.env.GOOGLE_CLIENT_SECRET
    && process.env.GOOGLE_REDIRECT_URI,
  );
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new AuthError(503, "Google Calendar ist auf dem Server noch nicht konfiguriert.");
  }
  return { clientId, clientSecret, redirectUri };
}

export function createGooglePkcePair() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function createGoogleAuthorizationUrl(config: GoogleOAuthConfig, state: string, challenge: string) {
  const url = new URL(AUTHORIZATION_URL);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GOOGLE_CALENDAR_SCOPES.join(" "));
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

async function tokenRequest(
  parameters: Record<string, string>,
  fetchImpl: FetchLike,
): Promise<GoogleTokenResponse> {
  let response: Response;
  try {
    response = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(parameters),
    });
  } catch {
    throw new GoogleCalendarError(0);
  }
  const data = await response.json().catch(() => null) as GoogleTokenResponse | null;
  if (!response.ok) {
    throw new GoogleCalendarError(response.status);
  }
  return data ?? {};
}

export async function exchangeGoogleCode(
  config: GoogleOAuthConfig,
  code: string,
  verifier: string,
  fetchImpl: FetchLike = fetch,
) {
  return tokenRequest({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code,
    code_verifier: verifier,
    grant_type: "authorization_code",
    redirect_uri: config.redirectUri,
  }, fetchImpl);
}

export async function refreshGoogleAccessToken(
  config: GoogleOAuthConfig,
  refreshToken: string,
  fetchImpl: FetchLike = fetch,
) {
  const data = await tokenRequest({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  }, fetchImpl);
  if (!data.access_token) {
    throw new AuthError(401, "Die Google-Verbindung ist abgelaufen. Bitte verbinde Google Calendar erneut.");
  }
  return data.access_token;
}

async function googleRequest<T>(
  accessToken: string,
  path: string,
  init: RequestInit,
  fetchImpl: FetchLike,
): Promise<T> {
  let response: Response;
  try {
    response = await fetchImpl(`${API_ROOT}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new GoogleCalendarError(0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new GoogleCalendarError(response.status);
  }
  return data as T;
}

export async function listGoogleCalendars(
  accessToken: string,
  fetchImpl: FetchLike = fetch,
): Promise<GoogleCalendarListEntry[]> {
  const calendars: GoogleCalendarListEntry[] = [];
  let pageToken: string | undefined;
  do {
    const query = new URLSearchParams({ maxResults: "250" });
    if (pageToken) {
      query.set("pageToken", pageToken);
    }
    const data = await googleRequest<{
      items?: Array<{ id: string; summary?: string; primary?: boolean; accessRole?: string }>;
      nextPageToken?: string;
    }>(accessToken, `/users/me/calendarList?${query.toString()}`, { method: "GET" }, fetchImpl);
    calendars.push(...(data.items ?? []).map((calendar) => ({
      id: calendar.id,
      summary: calendar.summary ?? calendar.id,
      primary: Boolean(calendar.primary),
      accessRole: calendar.accessRole ?? "reader",
    })));
    pageToken = data.nextPageToken;
  } while (pageToken && calendars.length < 2500);
  return calendars;
}

export function googleEventIdForReminder(reminderId: string) {
  const eventId = reminderId.replace(/-/g, "").toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(eventId)) {
    throw new Error("Ungültige Erinnerungs-ID für Google Calendar.");
  }
  return eventId;
}

function nextDay(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Ungültiges Erinnerungsdatum.");
  }
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

const typeLabels: Record<string, string> = {
  giessen: "Gießen",
  duengen: "Düngen",
  ernte: "Ernte",
  pflege: "Pflege",
  samen: "Saatgut",
};

const priorityLabels: Record<string, string> = {
  niedrig: "Niedrig",
  normal: "Normal",
  hoch: "Hoch",
};

export function createGoogleCalendarEventPayload(
  reminder: Pick<Reminder, "id" | "title" | "date" | "type" | "done" | "priority">,
) {
  return {
    summary: `${reminder.done ? "✓ " : ""}[Garten] ${reminder.title}`,
    description: [
      `Typ: ${typeLabels[reminder.type] ?? reminder.type}`,
      `Priorität: ${priorityLabels[reminder.priority] ?? reminder.priority}`,
      `Status: ${reminder.done ? "Erledigt" : "Offen"}`,
      `Garten-App-ID: ${reminder.id}`,
    ].join("\n"),
    start: { date: reminder.date },
    end: { date: nextDay(reminder.date) },
    extendedProperties: {
      private: { gartenappReminderId: reminder.id },
    },
  };
}

export async function upsertGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  reminder: Pick<Reminder, "id" | "title" | "date" | "type" | "done" | "priority">,
  fetchImpl: FetchLike = fetch,
) {
  const eventId = googleEventIdForReminder(reminder.id);
  const payload = createGoogleCalendarEventPayload(reminder);
  const eventPath = `/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`;
  try {
    await googleRequest(accessToken, eventPath, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }, fetchImpl);
    return { eventId, result: "updated" as const };
  } catch (error) {
    if (!(error instanceof GoogleCalendarError) || error.status !== 404) {
      throw error;
    }
  }

  try {
    await googleRequest(accessToken, `/calendars/${encodeURIComponent(calendarId)}/events`, {
      method: "POST",
      body: JSON.stringify({ id: eventId, ...payload }),
    }, fetchImpl);
    return { eventId, result: "created" as const };
  } catch (error) {
    if (!(error instanceof GoogleCalendarError) || error.status !== 409) {
      throw error;
    }
    await googleRequest(accessToken, eventPath, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }, fetchImpl);
    return { eventId, result: "updated" as const };
  }
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
  fetchImpl: FetchLike = fetch,
) {
  try {
    await googleRequest(accessToken, `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, {
      method: "DELETE",
    }, fetchImpl);
  } catch (error) {
    if (error instanceof GoogleCalendarError && (error.status === 404 || error.status === 410)) {
      return;
    }
    throw error;
  }
}

export function normalizeGoogleCalendarError(error: unknown) {
  if (!(error instanceof GoogleCalendarError)) {
    return error;
  }
  if (error.status === 401) {
    return new AuthError(401, "Die Google-Verbindung ist abgelaufen. Bitte verbinde Google Calendar erneut.");
  }
  if (error.status === 403) {
    return new AuthError(403, "Der Zugriff auf Google Calendar wurde verweigert. Prüfe die Freigaben und das API-Limit.");
  }
  return new AuthError(502, "Google Calendar ist momentan nicht erreichbar. Bitte versuche es später erneut.");
}
