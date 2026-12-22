"use client";

import { Check } from "lucide-react";
import { BedIllustration } from "@/components/garden/illustrations";
import { compareBeds } from "@/lib/garden-view";
import { cn } from "@/lib/utils";
import type { BedWithPlants } from "@/types";

type BedPlanProps = {
  beds: BedWithPlants[];
  selectedBedId?: string | null;
  onSelect: (bedId: string) => void;
  preview?: boolean;
  compactList?: boolean;
  className?: string;
};

export function BedPlan({
  beds,
  selectedBedId,
  onSelect,
  preview = false,
  compactList = false,
  className,
}: BedPlanProps) {
  const sortedBeds = [...beds].sort(compareBeds);
  const visibleBeds = preview ? sortedBeds.slice(0, 3) : sortedBeds;

  if (visibleBeds.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      {!preview && (
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.12em] text-muted">Schematische Ansicht</p>
      )}
      <div className={cn(
        "grid gap-4",
        preview ? "grid-cols-3" : "grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3",
        visibleBeds.length === 1 && "mx-auto max-w-sm grid-cols-1",
      )}>
        {visibleBeds.map((bed) => {
          const number = sortedBeds.indexOf(bed) + 1;
          const selected = selectedBedId === bed.id;
          const plantCount = bed.plants.length;
          return (
            <button
              key={bed.id}
              type="button"
              onClick={() => onSelect(bed.id)}
              aria-pressed={selected}
              aria-label={`Beet ${number}, ${bed.name}, ${plantCount} ${plantCount === 1 ? "Pflanze" : "Pflanzen"}`}
              className={cn(
                "group relative min-w-0 rounded-[10px] border bg-white/45 p-2 text-left transition-colors hover:bg-white focus-visible:z-10",
                selected ? "border-forest ring-2 ring-forest/20" : "border-transparent hover:border-line",
              )}
            >
              <span className={cn(
                "absolute left-3 top-3 z-10 flex h-7 min-w-7 items-center justify-center rounded-full border px-2 text-xs font-semibold",
                selected ? "border-forest bg-forest text-white" : "border-line bg-white text-forest",
              )}>
                {number}
              </span>
              {selected && (
                <span className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-forest text-white">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
              <BedIllustration color={bed.color} occupied={plantCount > 0} className="mx-auto max-h-40" />
              <span className="block truncate px-2 pb-1 text-center text-xs font-medium text-ink" title={bed.name}>
                {bed.name}
              </span>
            </button>
          );
        })}
      </div>

      {compactList && (
        <ul className="mt-5 divide-y divide-line border-y border-line" aria-label="Kompakte Beetliste">
          {sortedBeds.map((bed, index) => (
            <li key={bed.id}>
              <button
                type="button"
                onClick={() => onSelect(bed.id)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-3 px-2 py-2 text-left text-sm hover:bg-white",
                  selectedBedId === bed.id && "bg-sage-light font-semibold",
                )}
                aria-pressed={selectedBedId === bed.id}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-xs">{index + 1}</span>
                <span className="min-w-0 flex-1 break-words">{bed.name}</span>
                <span className="shrink-0 text-xs text-muted">{bed.plants.length} Pflanzen</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
