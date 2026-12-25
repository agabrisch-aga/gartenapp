"use client";

import { CalendarDays, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import { useResource } from "@/lib/use-resource";
import type {
  GoogleCalendarListEntry,
  GoogleCalendarStatus,
  GoogleCalendarSyncResult,
} from "@/types";

type BusyAction = "calendars" | "save" | "sync" | "disconnect" | "delete" | null;

function formatLastSync(value: string | null) {
  if (!value) {
    return "Noch nicht synchronisiert.";
  }
  return `Letzter Sync: ${new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))}`;
}

export function GoogleCalendarSettings() {
  const router = useRouter();
  const { data: status, error: statusError, loading, reload } = useResource<GoogleCalendarStatus>("/api/google-calendar");
  const [calendars, setCalendars] = useState<GoogleCalendarListEntry[]>([]);
  const [calendarChoice, setCalendarChoice] = useState<string | null>(null);
  const [calendarsLoading, setCalendarsLoading] = useState(false);
  const [busy, setBusy] = useState<BusyAction>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const connected = status?.connected ?? false;
  const configured = status?.configured ?? false;
  const selectedCalendarId = status?.calendarId ?? "";
  const calendarId = calendarChoice ?? selectedCalendarId;

  const loadCalendars = useCallback(async () => {
    setBusy("calendars");
    setCalendarsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/google-calendar/calendars", { cache: "no-store" });
      const data = await response.json() as { calendars?: GoogleCalendarListEntry[]; error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Die Kalenderliste konnte nicht geladen werden.");
      }
      setCalendars(data.calendars ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Kalenderliste konnte nicht geladen werden.");
    } finally {
      setCalendarsLoading(false);
      setBusy(null);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const url = new URL(window.location.href);
      const result = url.searchParams.get("google");
      if (!result) {
        return;
      }
      if (result === "connected") {
        setMessage("Google Calendar wurde verbunden. Wähle jetzt deinen Zielkalender aus.");
        setError(null);
      } else {
        setError("Die Google-Anmeldung war nicht erfolgreich. Bitte versuche es erneut.");
        setMessage(null);
      }
      url.searchParams.delete("google");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!connected || !configured) {
      return;
    }
    const timeout = window.setTimeout(() => void loadCalendars(), 0);
    return () => window.clearTimeout(timeout);
  }, [connected, configured, selectedCalendarId, loadCalendars]);

  async function saveCalendar() {
    if (!calendarId) {
      return;
    }
    if (status?.syncCount && calendarId !== status.calendarId && !window.confirm(
      "Beim Kalenderwechsel werden die bisher synchronisierten Termine aus dem alten Kalender gelöscht und beim nächsten Sync neu erstellt. Fortfahren?",
    )) {
      return;
    }
    setBusy("save");
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/api/google-calendar", "PUT", { calendarId });
      await reload();
      setCalendarChoice(null);
      setMessage("Der Zielkalender wurde gespeichert.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Der Kalender konnte nicht gespeichert werden.");
    } finally {
      setBusy(null);
    }
  }

  async function synchronize() {
    setBusy("sync");
    setError(null);
    setMessage(null);
    try {
      const result = await apiRequest("/api/google-calendar/sync", "POST", {}) as GoogleCalendarSyncResult;
      const summary = `${result.created} neu, ${result.updated} aktualisiert, ${result.deleted} gelöscht.`;
      if (result.failed > 0) {
        setError(`${summary} ${result.failed} Termine konnten nicht übertragen werden.`);
      } else {
        setMessage(`Synchronisation abgeschlossen: ${summary}`);
      }
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Synchronisation ist fehlgeschlagen.");
    } finally {
      setBusy(null);
    }
  }

  async function disconnect(deleteEvents: boolean) {
    const confirmation = deleteEvents
      ? "Alle synchronisierten Garten-Termine aus Google Calendar löschen und die Verbindung trennen?"
      : "Die Verbindung trennen? Bereits übertragene Termine bleiben in Google Calendar erhalten.";
    if (!window.confirm(confirmation)) {
      return;
    }
    setBusy(deleteEvents ? "delete" : "disconnect");
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/api/google-calendar", "DELETE", { deleteEvents });
      setCalendars([]);
      setCalendarChoice(null);
      await reload();
      setMessage(deleteEvents
        ? "Die Termine wurden gelöscht und die Verbindung getrennt."
        : "Die Verbindung wurde getrennt. Bestehende Google-Termine bleiben erhalten.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Verbindung konnte nicht getrennt werden.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Panel>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-light text-forest">
          <CalendarDays className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-serif text-2xl font-semibold text-forest">Google Calendar</h2>
          <p className="mt-1 text-sm text-muted">Übertrage deine Garten-Erinnerungen in einen ausgewählten Google-Kalender.</p>
        </div>
      </div>

      {loading && <p className="mt-4 text-sm text-muted">Verbindungsstatus wird geladen …</p>}
      {statusError && <p role="alert" className="mt-4 text-sm text-terracotta">{statusError}</p>}
      {status && !loading && (
        <div className="mt-5 space-y-4">
          {!status.configured && (
            <p role="alert" className="rounded-[10px] border border-terracotta/30 bg-terracotta/5 p-3 text-sm text-terracotta-dark">
              Google Calendar ist auf diesem Server noch nicht konfiguriert. Die benötigten OAuth-Zugangsdaten sind in der README beschrieben.
            </p>
          )}
          {!status.connected ? (
            <div className="space-y-3">
              <p className="text-sm leading-6 text-muted">
                Verbinde dein Google-Konto mit OAuth. Der Refresh-Token wird verschlüsselt auf dem Server gespeichert und niemals an den Browser zurückgegeben.
              </p>
              <Button
                onClick={() => router.push("/api/google-calendar/connect")}
                disabled={!status.configured || Boolean(busy)}
              >
                Mit Google verbinden
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-[10px] bg-sage-light/60 p-3 text-sm text-forest">
                <p className="font-medium">Google-Konto verbunden</p>
                <p className="mt-1 text-xs text-muted">{status.calendarSummary ?? "Noch kein Zielkalender ausgewählt."}</p>
              </div>
              <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
                <Field label="Zielkalender">
                  <Select
                    value={calendarId}
                    onChange={(event) => setCalendarChoice(event.target.value)}
                    disabled={Boolean(busy) || calendarsLoading || !status.configured}
                  >
                    <option value="">Kalender auswählen</option>
                    {calendars.map((calendar) => {
                      const writable = calendar.accessRole === "owner" || calendar.accessRole === "writer";
                      return (
                        <option key={calendar.id} value={calendar.id} disabled={!writable}>
                          {calendar.summary}{calendar.primary ? " (primär)" : ""}{writable ? "" : " (nur lesen)"}
                        </option>
                      );
                    })}
                  </Select>
                </Field>
                <Button
                  variant="secondary"
                  onClick={() => void saveCalendar()}
                  disabled={!calendarId || calendarId === status.calendarId || Boolean(busy) || calendarsLoading}
                >
                  {busy === "save" ? "Speichere …" : "Kalender speichern"}
                </Button>
              </div>
              {calendarsLoading && <p className="text-sm text-muted">Kalenderliste wird geladen …</p>}
              {!calendarsLoading && calendars.length === 0 && status.configured && (
                <p className="text-sm text-muted">Keine Kalender gefunden. Du kannst die Liste erneut laden.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => void synchronize()}
                  disabled={!status.calendarId || !status.configured || Boolean(busy)}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {busy === "sync" ? "Synchronisiere …" : "Jetzt synchronisieren"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void loadCalendars()}
                  disabled={Boolean(busy) || !status.configured}
                >
                  Kalenderliste aktualisieren
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => router.push("/api/google-calendar/connect")}
                  disabled={Boolean(busy) || !status.configured}
                >
                  Google-Zugang erneuern
                </Button>
              </div>
              <p className="text-xs leading-5 text-muted">
                Alle Erinnerungen werden als ganztägige Termine übertragen. Änderungen und Löschungen werden beim nächsten manuellen Sync nachgezogen. Ein Kalenderwechsel entfernt vorher die alten Sync-Termine.
              </p>
              <p className="text-xs text-muted">{status.syncCount} verknüpfte Erinnerungen · {formatLastSync(status.lastSyncAt)}</p>
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                <Button
                  variant="secondary"
                  onClick={() => void disconnect(false)}
                  disabled={Boolean(busy)}
                >
                  Verbindung trennen
                </Button>
                <Button
                  variant="danger"
                  onClick={() => void disconnect(true)}
                  disabled={Boolean(busy) || !status.configured}
                >
                  {busy === "delete" ? "Lösche …" : "Termine löschen & trennen"}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
      {message && <p role="status" className="mt-4 text-sm text-forest">{message}</p>}
      {error && <p role="alert" className="mt-4 text-sm text-terracotta">{error}</p>}
    </Panel>
  );
}
