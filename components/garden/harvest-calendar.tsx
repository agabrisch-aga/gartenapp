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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-forest">Ernte-Kalender</h3>
          <p className="text-sm text-muted">
            Geplante Erntezeiträume und tatsächliche Ernten auf einen Blick.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setMonth(addMonths(month, -1))}>
            Zurück
          </Button>
          <p className="min-w-36 text-center text-sm font-medium text-forest">
            {format(month, "MMMM yyyy", { locale: de })}
          </p>
          <Button variant="secondary" onClick={() => setMonth(addMonths(month, 1))}>
            Weiter
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted">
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
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white p-3 shadow-sm">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 gap-1">
              {weekDays.map((day) => (
                <div key={day} className="p-2 text-center text-xs font-semibold text-muted">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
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
                    className={`min-h-24 rounded-lg border p-2 ${
                      outsideMonth
                        ? "border-paper-deep bg-paper text-muted"
                        : "border-forest/10 bg-white text-ink"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium">{format(day, "d")}</span>
                      {harvestedQuantity > 0 && (
                        <span className="text-[10px] font-medium text-terracotta">
                          {harvestedQuantity.toFixed(1)} kg
                        </span>
                      )}
                    </div>
                    <div className="mt-1 space-y-1">
                      {plannedPlants.slice(0, 2).map((plant) => (
                        <div
                          key={plant.id}
                          className="flex items-center gap-1 text-[10px] text-forest-soft"
                          title={`${plant.name}: geplanter Erntezeitraum`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-forest" />
                          <span aria-hidden="true">{plant.emoji}</span>
                        </div>
                      ))}
                      {dayEntries.slice(0, 2).map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center gap-1 text-[10px] text-terracotta"
                          title={`${entry.plant.name}: ${entry.quantity} kg geerntet`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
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
