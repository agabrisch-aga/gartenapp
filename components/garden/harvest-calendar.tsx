"use client";

import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { de } from "date-fns/locale";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import {
  getCalendarEventsForDate,
  getCalendarReminderCandidates,
  getCalendarReminderKey,
  type CalendarCategory,
  type CalendarEvent,
} from "@/lib/garden-calendar";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";
import type { HarvestEntryWithPlant, Plant, Reminder } from "@/types";

const weekDays = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const filters: Array<{ value: "alle" | CalendarCategory; label: string }> = [
  { value: "alle", label: "Alle" },
  { value: "aussaat", label: "Aussaat" },
  { value: "pflanzung", label: "Pflanzung" },
  { value: "ernte", label: "Ernte" },
];
const categoryLabels: Record<CalendarCategory, string> = {
  aussaat: "Aussaat",
  pflanzung: "Pflanzung",
  ernte: "Ernte",
};
const sourceLabels: Record<CalendarEvent["source"], string> = {
  empfehlung: "Empfehlung",
  eingetragen: "Eingetragen",
  geerntet: "Geerntet",
};
const sourceClasses: Record<CalendarEvent["source"], string> = {
  empfehlung: "bg-gold",
  eingetragen: "bg-forest",
  geerntet: "bg-terracotta",
};

function eventMatchesFilter(event: CalendarEvent, filter: "alle" | CalendarCategory) {
  return filter === "alle" || event.category === filter;
}

export function HarvestCalendar() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [filter, setFilter] = useState<"alle" | CalendarCategory>("alle");
  const [selectedReminderIds, setSelectedReminderIds] = useState<Set<string>>(() => new Set());
  const [importing, setImporting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const plantsResource = useResource<Plant[]>("/api/plants");
  const entriesResource = useResource<HarvestEntryWithPlant[]>("/api/harvest");
  const remindersResource = useResource<Reminder[]>("/api/reminders");

  const loading = plantsResource.loading || entriesResource.loading;
  const error = plantsResource.error ?? entriesResource.error;
  const plants = plantsResource.data ?? [];
  const entries = entriesResource.data ?? [];
  const reminders = remindersResource.data ?? [];
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });
  const eventsByDate = new Map<string, CalendarEvent[]>();

  for (const day of days) {
    const date = format(day, "yyyy-MM-dd");
    const events = getCalendarEventsForDate(date, plants, entries)
      .filter((event) => eventMatchesFilter(event, filter));
    eventsByDate.set(date, events);
  }

  const selectedEvents = getCalendarEventsForDate(selectedDate, plants, entries)
    .filter((event) => eventMatchesFilter(event, filter));
  const monthKey = format(month, "yyyy-MM");
  const candidates = getCalendarReminderCandidates(monthKey, plants);
  const existingReminderKeys = new Set(reminders.map((reminder) =>
    getCalendarReminderKey(reminder.title, reminder.date, reminder.type),
  ));
  const selectedCandidates = candidates.filter((candidate) =>
    selectedReminderIds.has(candidate.id)
    && !existingReminderKeys.has(getCalendarReminderKey(candidate.title, candidate.date, candidate.type)),
  );

  function clearReminderSelection() {
    setSelectedReminderIds(new Set());
    setActionMessage(null);
    setActionError(null);
  }

  function showMonth(nextMonth: Date, nextSelectedDate: string) {
    setMonth(startOfMonth(nextMonth));
    setSelectedDate(nextSelectedDate);
    clearReminderSelection();
  }

  function selectDay(date: string) {
    const parsed = parseISO(date);
    if (!isSameMonth(parsed, month)) {
      showMonth(parsed, date);
      return;
    }
    setSelectedDate(date);
    setActionMessage(null);
    setActionError(null);
  }

  function toggleReminder(id: string) {
    setSelectedReminderIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setActionMessage(null);
    setActionError(null);
  }

  async function importReminders() {
    if (selectedCandidates.length === 0) {
      return;
    }

    setImporting(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const result = await apiRequest("/api/calendar/reminders", "POST", {
        items: selectedCandidates.map((candidate) => ({
          title: candidate.title,
          date: candidate.date,
          type: candidate.type,
          priority: candidate.priority,
          done: false,
        })),
      }) as { created: number; skipped: number };
      await remindersResource.reload();
      setSelectedReminderIds(new Set());
      setActionMessage(
        `${result.created} ${result.created === 1 ? "Erinnerung" : "Erinnerungen"} angelegt.`
        + (result.skipped > 0 ? ` ${result.skipped} Duplikate übersprungen.` : ""),
      );
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Erinnerungen konnten nicht angelegt werden.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <h2 id="gartenkalender" className="font-serif text-2xl font-semibold text-forest">Gartenkalender</h2>
            <p className="mt-1 text-sm text-muted">
              Kultur-Empfehlungen, eigene Pflanzdaten und tatsächliche Ernten getrennt auf einen Blick.
            </p>
          </div>
          <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:w-auto">
            <Button
              variant="secondary"
              className="px-2 sm:px-4"
              onClick={() => showMonth(addMonths(month, -1), format(addMonths(month, -1), "yyyy-MM-dd"))}
            >
              Zurück
            </Button>
            <p className="min-w-0 text-center text-xs font-medium text-forest sm:min-w-36 sm:text-sm" aria-live="polite">
              {format(month, "MMMM yyyy", { locale: de })}
            </p>
            <Button
              variant="secondary"
              className="px-2 sm:px-4"
              onClick={() => showMonth(addMonths(month, 1), format(addMonths(month, 1), "yyyy-MM-dd"))}
            >
              Weiter
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Kalenderbereich filtern">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={cn(
                "min-h-11 rounded-full border px-3 text-xs font-semibold",
                filter === item.value
                  ? "border-forest bg-forest text-white"
                  : "border-line bg-white text-muted hover:bg-paper",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 text-[11px] text-muted sm:gap-4 sm:text-xs">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-gold" /> Empfehlung</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-forest" /> Eingetragen</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-terracotta" /> Geerntet</span>
        </div>

        {loading && <p className="text-sm text-muted">Kalender wird geladen …</p>}
        {error && <p role="alert" className="text-sm text-terracotta">{error}</p>}

        {!loading && !error && (
          <>
            <div className="rounded-2xl border border-forest/10 bg-white p-2 sm:p-3">
              <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
                {weekDays.map((day) => (
                  <div key={day} className="p-1 text-center text-[10px] font-semibold text-muted sm:p-2 sm:text-xs">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
                {days.map((day) => {
                  const date = format(day, "yyyy-MM-dd");
                  const events = eventsByDate.get(date) ?? [];
                  const outsideMonth = !isSameMonth(day, month);
                  const selected = selectedDate === date;

                  return (
                    <button
                      key={date}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`${formatDate(date)}: ${events.length} Kalendereinträge`}
                      onClick={() => selectDay(date)}
                      className={cn(
                        "min-h-20 rounded-md border p-1 text-left align-top sm:min-h-24 sm:rounded-lg sm:p-2",
                        outsideMonth ? "border-paper-deep bg-paper text-muted" : "border-forest/10 bg-white text-ink",
                        selected && "border-forest ring-2 ring-forest/20",
                      )}
                    >
                      <span className="text-[10px] font-medium sm:text-xs">{format(day, "d")}</span>
                      <span className="mt-2 flex flex-wrap gap-1" aria-hidden="true">
                        {events.slice(0, 4).map((event) => (
                          <span key={event.id} className={cn("h-1.5 w-1.5 rounded-full", sourceClasses[event.source])} />
                        ))}
                      </span>
                      <span className="sr-only">{events.map((event) => event.title).join("; ")}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-line pt-4" aria-live="polite">
              <h3 className="font-semibold text-forest">{formatDate(selectedDate)}</h3>
              {selectedEvents.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Keine Einträge in diesem Bereich.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {selectedEvents.map((event) => (
                    <li key={event.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3 text-sm">
                      <span className={cn("h-2 w-2 shrink-0 rounded-full", sourceClasses[event.source])} aria-hidden="true" />
                      <span className="min-w-0 flex-1 font-medium text-ink">{event.title}</span>
                      <span className="text-xs text-muted">{categoryLabels[event.category]} · {sourceLabels[event.source]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <p className="text-xs leading-5 text-muted">
          Kulturzeiten sind Richtwerte für Mitteleuropa. Region, Witterung und Sorte können abweichen; deine eingetragenen Daten werden nicht überschrieben.
        </p>
      </Panel>

      <Panel className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-forest">Erinnerungen für {format(month, "MMMM yyyy", { locale: de })}</h2>
            <p className="mt-1 text-sm text-muted">Wähle einzeln aus, was in deinen Aufgaben erscheinen soll.</p>
          </div>
          <Link href="/erinnerungen" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">
            Alle Erinnerungen
          </Link>
        </div>

        {remindersResource.error && (
          <p className="text-sm text-terracotta">Vorhandene Erinnerungen konnten nicht geladen werden. Duplikate prüft auch der Server.</p>
        )}
        {!plantsResource.loading && candidates.length === 0 && (
          <p className="text-sm text-muted">Für diesen Monat gibt es keine Kalender-Erinnerungen.</p>
        )}
        {candidates.length > 0 && (
          <ul className="divide-y divide-line border-y border-line">
            {candidates.map((candidate) => {
              const duplicate = existingReminderKeys.has(
                getCalendarReminderKey(candidate.title, candidate.date, candidate.type),
              );
              return (
                <li key={candidate.id}>
                  <label className={cn("flex min-h-14 cursor-pointer items-start gap-3 py-3", duplicate && "cursor-default opacity-60")}>
                    <input
                      type="checkbox"
                      className="mt-1 h-5 w-5 shrink-0 accent-forest"
                      checked={selectedReminderIds.has(candidate.id) && !duplicate}
                      disabled={duplicate || importing}
                      onChange={() => toggleReminder(candidate.id)}
                      aria-label={`${candidate.title} als Erinnerung auswählen`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-medium text-ink">{candidate.title}</span>
                      <span className="mt-1 block text-xs text-muted">
                        {formatDate(candidate.date)} · {sourceLabels[candidate.source]}
                        {duplicate ? " · bereits als Erinnerung vorhanden" : ""}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        <Button onClick={() => void importReminders()} disabled={importing || selectedCandidates.length === 0}>
          {importing ? "Speichere …" : `Ausgewählte erinnern (${selectedCandidates.length})`}
        </Button>
        {actionError && <p role="alert" className="text-sm text-terracotta">{actionError}</p>}
        {actionMessage && <p role="status" className="text-sm text-forest">{actionMessage}</p>}
      </Panel>
    </div>
  );
}
