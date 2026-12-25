"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form-controls";
import { formatDate } from "@/lib/dates";
import {
  SEASON_FILTERS,
  SEASON_LABELS,
  getDateFromDayOfYear,
  getDayOfYear,
  getSeasonRange,
  type SeasonFilter,
} from "@/lib/garden-seasons";
import { cn } from "@/lib/utils";

const shortDateFormatter = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

function shortDate(value: string) {
  return shortDateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}

export function SeasonTimeline({
  year,
  date,
  filter,
  years,
  onYearChange,
  onDateChange,
  onFilterChange,
}: {
  year: number;
  date: string;
  filter: SeasonFilter;
  years: readonly number[];
  onYearChange: (year: number) => void;
  onDateChange: (date: string) => void;
  onFilterChange: (filter: SeasonFilter) => void;
}) {
  const titleId = useId();
  const sliderId = useId();
  const range = getSeasonRange(year, filter);
  const minimum = getDayOfYear(range.start);
  const maximum = getDayOfYear(range.end);
  const value = getDayOfYear(date);

  return (
    <section className="space-y-4 rounded-[10px] border border-line bg-white p-4" aria-labelledby={titleId}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id={titleId} className="font-serif text-2xl font-semibold text-forest">Saisonverlauf</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Wähle ein Datum, um die Belegung deiner Beete im Jahresverlauf zu sehen.</p>
        </div>
        <Field label="Jahr" className="sm:w-32">
          <Select value={year} onChange={(event) => onYearChange(Number(event.target.value))}>
            {years.map((option) => <option key={option} value={option}>{option}</option>)}
          </Select>
        </Field>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Saisonfilter">
        {SEASON_FILTERS.map((option) => (
          <Button
            key={option}
            variant={filter === option ? "primary" : "secondary"}
            aria-pressed={filter === option}
            onClick={() => onFilterChange(option)}
          >
            {SEASON_LABELS[option]}
          </Button>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={sliderId} className="text-sm font-medium text-ink">Belegungsdatum</label>
          <output htmlFor={sliderId} className="font-semibold text-forest">{formatDate(date)}</output>
        </div>
        <input
          id={sliderId}
          type="range"
          min={minimum}
          max={maximum}
          step={1}
          value={value}
          onChange={(event) => onDateChange(getDateFromDayOfYear(year, Number(event.target.value)))}
          className="h-11 w-full cursor-pointer accent-terracotta"
          aria-valuetext={formatDate(date)}
        />
        <div className="flex items-center justify-between gap-3 text-xs text-muted">
          <span>{shortDate(range.start)}</span>
          <span className={cn("font-medium", filter === "alle" ? "text-forest" : "text-muted")}>
            {filter === "alle" ? "Gesamtes Jahr" : SEASON_LABELS[filter]}
          </span>
          <span>{shortDate(range.end)}</span>
        </div>
      </div>
    </section>
  );
}
