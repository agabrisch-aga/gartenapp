"use client";

import { Search, X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/form-controls";
import { suggestPlantEmoji } from "@/lib/plant-emoji";
import { searchSeeds } from "@/lib/seed-search";
import type { Seed } from "@/types";

function getSeedDetails(seed: Seed) {
  return [seed.category, seed.variety, seed.location].filter(Boolean).join(" · ");
}

export function SeedSearchPicker({
  seeds,
  value,
  onChange,
  disabled = false,
  loading = false,
  invalid = false,
  autoFocus = false,
}: {
  seeds: Seed[];
  value: string;
  onChange: (seedId: string) => void;
  disabled?: boolean;
  loading?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  const inputId = useId();
  const resultsId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { matches, total } = searchSeeds(seeds, query);
  const selected = seeds.find((seed) => seed.id === value);
  const showResults = open && Boolean(query.trim()) && !disabled;

  function selectSeed(seed: Seed) {
    onChange(seed.id);
    setQuery("");
    setOpen(false);
  }

  function clearSelection() {
    onChange("");
    setQuery("");
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setQuery("");
      setOpen(false);
    }
    if (event.key === "Enter" && showResults && matches[0]) {
      event.preventDefault();
      selectSeed(matches[0]);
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
        Saatgut übernehmen (optional)
      </label>
      {selected && (
        <div className="flex items-center gap-3 rounded-[10px] border border-forest/15 bg-sage-light px-3 py-2 text-forest">
          <span className="text-xl" aria-hidden="true">{suggestPlantEmoji(selected.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{selected.name}</p>
            {getSeedDetails(selected) && <p className="truncate text-xs text-muted">{getSeedDetails(selected)}</p>}
          </div>
          <button
            type="button"
            onClick={clearSelection}
            disabled={disabled}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md hover:bg-white/70"
            aria-label="Saatgut-Verknüpfung entfernen"
          >
            <X className="h-4 w-4" />
          </button>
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
          placeholder="Name oder Sorte eingeben …"
          autoComplete="off"
          aria-controls={resultsId}
          aria-invalid={invalid}
          data-autofocus={autoFocus ? true : undefined}
          className="pl-9"
        />
      </div>
      <p className="text-xs text-muted">Live-Vorschläge aus deinem Saatgut; höchstens 8 Treffer.</p>
      {showResults && (
        <div id={resultsId} className="max-h-80 space-y-1 overflow-y-auto rounded-[10px] border border-line bg-white p-2 shadow-sm" aria-live="polite">
          {loading && <p className="px-3 py-2 text-sm text-muted">Saatgut wird geladen …</p>}
          {!loading && matches.map((seed) => (
            <button
              key={seed.id}
              type="button"
              onClick={() => selectSeed(seed)}
              className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-paper focus:bg-paper focus:outline-none focus:ring-2 focus:ring-forest/20"
            >
              <span className="text-xl" aria-hidden="true">{suggestPlantEmoji(seed.name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{seed.name}</span>
                {getSeedDetails(seed) && <span className="block truncate text-xs text-muted">{getSeedDetails(seed)}</span>}
              </span>
              <span className="shrink-0 text-xs text-muted">{seed.quantity} Stück</span>
            </button>
          ))}
          {!loading && matches.length === 0 && <p className="px-3 py-2 text-sm text-muted">Kein passendes Saatgut gefunden.</p>}
          {!loading && total > matches.length && (
            <p className="px-3 py-2 text-xs text-muted">{total - matches.length} weitere Treffer – bitte genauer suchen.</p>
          )}
        </div>
      )}
    </div>
  );
}
