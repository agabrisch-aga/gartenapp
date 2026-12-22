"use client";

import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { de } from "date-fns/locale";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useResource } from "@/lib/use-resource";
import type { HarvestEntryWithPlant, Plant } from "@/types";

const weekDays = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function plantHarvestsOn(plant: Plant, date: string) {
  if (plant.harvestStart && plant.harvestEnd) {
    return plant.harvestStart <= date && date <= plant.harvestEnd;
  }
  if (plant.harvestStart) {
    return plant.harvestStart === date;
  }
  if (plant.harvestEnd) {
    return plant.harvestEnd === date;
  }
  return false;
}

export function HarvestCalendar() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const {
    data: plants,
    error: plantsError,
    loading: plantsLoading,
  } = useResource<Plant[]>("/api/plants");
  const {
    data: entries,
    error: entriesError,
    loading: entriesLoading,
  } = useResource<HarvestEntryWithPlant[]>("/api/harvest");

  const loading = plantsLoading || entriesLoading;
  const error = plantsError ?? entriesError;
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });
  const entriesByDate = new Map<string, HarvestEntryWithPlant[]>();

  for (const entry of entries ?? []) {
    const dayEntries = entriesByDate.get(entry.date) ?? [];
    dayEntries.push(entry);
    entriesByDate.set(entry.date, dayEntries);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-forest">Ernte-Kalender</h3>
          <p className="text-sm text-muted">
            Geplante Erntezeiträume und tatsächliche Ernten auf einen Blick.
          </p>
        </div>
        <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:w-auto">
          <Button
            variant="secondary"
            className="px-2 sm:px-4"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            Zurück
          </Button>
          <p
            className="min-w-0 text-center text-xs font-medium text-forest sm:min-w-36 sm:text-sm"
            aria-live="polite"
          >
            {format(month, "MMMM yyyy", { locale: de })}
          </p>
          <Button
            variant="secondary"
            className="px-2 sm:px-4"
            onClick={() => setMonth(addMonths(month, 1))}
          >
            Weiter
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-[11px] text-muted sm:gap-4 sm:text-xs">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-forest" /> Erntezeitraum
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-gold" /> Geerntet
        </span>
      </div>

      {loading && <p className="text-sm text-muted">Kalender wird geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}

      {!loading && !error && (
        <div className="rounded-2xl border border-forest/10 bg-white p-2 shadow-sm sm:p-3">
          <div className="min-w-0">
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
                const dayEntries = entriesByDate.get(date) ?? [];
                const plannedPlants = (plants ?? []).filter((plant) =>
                  plantHarvestsOn(plant, date),
                );
                const harvestedQuantity = dayEntries.reduce((sum, entry) => sum + entry.quantity, 0);
                const outsideMonth = !isSameMonth(day, month);

                return (
                  <div
                    key={date}
                    className={`min-h-16 rounded-md border p-1 sm:min-h-24 sm:rounded-lg sm:p-2 ${
                      outsideMonth
                        ? "border-paper-deep bg-paper text-muted"
                        : "border-forest/10 bg-white text-ink"
                    }`}
                  >
                    <div className="flex flex-col items-start gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-1">
                      <span className="text-[10px] font-medium sm:text-xs">{format(day, "d")}</span>
                      {harvestedQuantity > 0 && (
                        <>
                          <span className="hidden text-[10px] font-medium text-terracotta sm:inline">
                            {harvestedQuantity.toFixed(1)} kg
                          </span>
                          <span className="sr-only sm:hidden">
                            {harvestedQuantity.toFixed(1)} kg geerntet
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-0.5 sm:block sm:space-y-1">
                      {plannedPlants.slice(0, 2).map((plant) => (
                        <div
                          key={plant.id}
                          className="flex items-center gap-0.5 text-[10px] text-forest-soft sm:gap-1"
                          title={`${plant.name}: geplanter Erntezeitraum`}
                        >
                          <span className="h-1 w-1 shrink-0 rounded-full bg-forest sm:h-1.5 sm:w-1.5" />
                          <span aria-hidden="true">{plant.emoji}</span>
                        </div>
                      ))}
                      {dayEntries.slice(0, 2).map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center gap-0.5 text-[10px] text-terracotta sm:gap-1"
                          title={`${entry.plant.name}: ${entry.quantity} kg geerntet`}
                        >
                          <span className="h-1 w-1 shrink-0 rounded-full bg-gold sm:h-1.5 sm:w-1.5" />
                          <span aria-hidden="true">{entry.plant.emoji}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
