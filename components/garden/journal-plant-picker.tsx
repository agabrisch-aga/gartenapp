"use client";

import { Search, X } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/form-controls";
import {
  createJournalOptions,
  searchJournalOptions,
  type JournalOption,
} from "@/lib/journal-options";
import type { Plant, Seed } from "@/types";

type JournalSelection = {
  plantId: string;
  seedId: string;
};

function getOptionDetails(option: JournalOption) {
  return [option.category, option.variety, option.location].filter(Boolean).join(" · ");
}

export function JournalPlantPicker({
  plants,
  seeds,
  value,
  onChange,
  disabled = false,
}: {
  plants: Plant[];
  seeds: Seed[];
  value: JournalSelection;
  onChange: (value: JournalSelection) => void;
  disabled?: boolean;
}) {
  const inputId = useId();
  const resultsId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const options = useMemo(() => createJournalOptions(plants, seeds), [plants, seeds]);
  const { matches, total } = searchJournalOptions(options, query);
  const selected = options.filter((option) =>
    option.kind === "plant" ? option.id === value.plantId : option.id === value.seedId,
  );
  const showResults = open && Boolean(query.trim()) && !disabled;

  function select(option: JournalOption) {
    onChange(option.kind === "plant"
      ? { plantId: option.id, seedId: "" }
      : { plantId: "", seedId: option.id });
    setQuery("");
    setOpen(false);
  }

  function remove(option: JournalOption) {
    onChange({
      plantId: option.kind === "plant" ? "" : value.plantId,
      seedId: option.kind === "seed" ? "" : value.seedId,
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setQuery("");
      setOpen(false);
    }
    if (event.key === "Enter" && showResults && matches[0]) {
      event.preventDefault();
      select(matches[0]);
    }
  }

  return (
    <div
      className="space-y-2"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <label htmlFor={inputId} className="block text-sm font-medium text-ink">
        Pflanze oder Saatgut (optional)
      </label>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((option) => (
            <span
              key={option.key}
              className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-forest/15 bg-sage-light px-3 py-2 text-sm text-forest"
            >
              <span>{option.emoji} {option.name}</span>
              <span className="text-xs text-muted">{option.kind === "plant" ? "Pflanze" : "Saatgut"}</span>
              <button
                type="button"
                onClick={() => remove(option)}
                disabled={disabled}
                className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md hover:bg-white/70"
                aria-label={`${option.name} entfernen`}
              >
                <X className="h-4 w-4" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted" />
        <Input
          id={inputId}
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Name, Sorte oder Kategorie suchen …"
          autoComplete="off"
          aria-controls={resultsId}
          className="pl-9"
        />
      </div>
      <p className="text-xs text-muted">Suche auch über Sorte, Kategorie und Lagerort; höchstens 8 Treffer.</p>
      {showResults && (
        <div id={resultsId} className="max-h-80 space-y-1 overflow-y-auto rounded-[10px] border border-line bg-white p-2 shadow-sm" aria-live="polite">
          {matches.map((option) => {
            const details = getOptionDetails(option);
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => select(option)}
                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-paper focus:bg-paper focus:outline-none focus:ring-2 focus:ring-forest/20"
              >
                <span className="text-xl" aria-hidden="true">{option.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{option.name}</span>
                  {details && <span className="block truncate text-xs text-muted">{details}</span>}
                </span>
                <span className="shrink-0 rounded-full bg-sage-light px-2 py-1 text-xs text-forest">
                  {option.kind === "plant" ? "Pflanze" : "Saatgut"}
                </span>
              </button>
            );
          })}
          {matches.length === 0 && <p className="px-3 py-2 text-sm text-muted">Keine passenden Einträge gefunden.</p>}
          {total > matches.length && (
            <p className="px-3 py-2 text-xs text-muted">{total - matches.length} weitere Treffer – bitte genauer suchen.</p>
          )}
        </div>
      )}
    </div>
  );
}
