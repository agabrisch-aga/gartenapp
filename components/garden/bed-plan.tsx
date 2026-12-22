"use client";

import { Check, Expand, Move, Route } from "lucide-react";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { BedSurface } from "@/components/garden/bed-surface";
import { PathSurface } from "@/components/garden/path-surface";
import {
  BED_GRID_COLUMNS,
  BED_MIN_WIDTH,
  layoutsEqual,
  moveBedLayout,
  rectanglesOverlap,
  resizeBedLayout,
  type BedLayout,
} from "@/lib/bed-layout";
import { getGardenPlanEntries, type GardenPlanEntry } from "@/lib/garden-plan-layout";
import { cn } from "@/lib/utils";
import type { BedWithPlants, GardenPath } from "@/types";

type BedPlanProps = {
  beds: BedWithPlants[];
  paths?: GardenPath[];
  selectedBedId?: string | null;
  selectedPathId?: string | null;
  onSelect: (bedId: string) => void;
  onSelectPath?: (pathId: string) => void;
  preview?: boolean;
  compactList?: boolean;
  className?: string;
  arranging?: boolean;
  layoutSavingId?: string | null;
  gridCellSizeCm?: number | null;
  onLayoutChange?: (bedId: string, layout: BedLayout) => Promise<void>;
  onPathLayoutChange?: (pathId: string, layout: BedLayout) => Promise<void>;
};

type DragState = {
  key: string;
  elementType: "bed" | "path";
  elementId: string;
  mode: "move" | "resize";
  pointerId: number;
  startClientX: number;
  startClientY: number;
  origin: BedLayout;
  current: BedLayout;
  cellWidth: number;
  rowHeight: number;
  gap: number;
  moved: boolean;
  blocked: boolean;
};

function entryKey(entry: GardenPlanEntry) {
  return `${entry.bed.elementType}:${entry.bed.source.id}`;
}

export function BedPlan({
  beds,
  paths = [],
  selectedBedId,
  selectedPathId,
  onSelect,
  onSelectPath,
  preview = false,
  compactList = false,
  className,
  arranging = false,
  layoutSavingId = null,
  gridCellSizeCm,
  onLayoutChange,
  onPathLayoutChange,
}: BedPlanProps) {
  const baseEntries = getGardenPlanEntries(beds, paths);
  const [drafts, setDrafts] = useState<Record<string, BedLayout>>({});
  const [collisionId, setCollisionId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const entries = baseEntries
    .map((entry) => {
      const key = entryKey(entry);
      const draft = drafts[key];
      return draft ? { ...entry, layout: draft } : entry;
    })
    .sort((a, b) => a.layout.layoutY - b.layout.layoutY
      || a.layout.layoutX - b.layout.layoutX
      || a.bed.source.name.localeCompare(b.bed.source.name, "de"));
  const bedEntries = entries.filter((entry) => entry.bed.elementType === "bed");
  const bedNumbers = new Map(bedEntries.map((entry, index) => [entry.bed.source.id, index + 1] as const));
  const visibleEntries = preview ? bedEntries.slice(0, 3) : entries;
  const rowCount = Math.max(2, ...entries.map((entry) => entry.layout.layoutY + entry.layout.layoutHeight));

  function startDrag(
    event: ReactPointerEvent<HTMLButtonElement>,
    entry: GardenPlanEntry,
    mode: DragState["mode"],
  ) {
    const saveHandler = entry.bed.elementType === "bed" ? onLayoutChange : onPathLayoutChange;
    if (!arranging || !saveHandler || layoutSavingId || event.button !== 0) {
      return;
    }
    const bounds = gridRef.current?.getBoundingClientRect();
    if (!bounds) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const desktop = window.matchMedia("(min-width: 640px)").matches;
    const gap = desktop ? 8 : 4;
    const rowHeight = desktop ? 96 : 72;
    const cellWidth = (bounds.width - gap * (BED_GRID_COLUMNS - 1)) / BED_GRID_COLUMNS;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      key: entryKey(entry),
      elementType: entry.bed.elementType,
      elementId: entry.bed.source.id,
      mode,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origin: entry.layout,
      current: entry.layout,
      cellWidth,
      rowHeight,
      gap,
      moved: false,
      blocked: false,
    };
    setCollisionId(null);
  }

  function updateDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const deltaX = Math.round((event.clientX - drag.startClientX) / (drag.cellWidth + drag.gap));
    const deltaY = Math.round((event.clientY - drag.startClientY) / (drag.rowHeight + drag.gap));
    const candidate = drag.mode === "move"
      ? moveBedLayout(drag.origin, deltaX, deltaY)
      : resizeBedLayout(drag.origin, deltaX, deltaY, drag.elementType === "path" ? 1 : BED_MIN_WIDTH);
    const collides = entries.some((entry) => entryKey(entry) !== drag.key
      && rectanglesOverlap(entry.layout, candidate));
    if (collides) {
      drag.blocked = true;
      setCollisionId(drag.key);
      return;
    }

    drag.blocked = false;
    setCollisionId(null);
    if (layoutsEqual(drag.current, candidate)) {
      return;
    }
    drag.current = candidate;
    drag.moved = drag.moved || !layoutsEqual(candidate, drag.origin);
    setDrafts((current) => ({ ...current, [drag.key]: candidate }));
  }

  async function finishDrag(event: ReactPointerEvent<HTMLButtonElement>, commit: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    setCollisionId(null);
    const saveHandler = drag.elementType === "bed" ? onLayoutChange : onPathLayoutChange;
    const shouldSave = commit
      && Boolean(saveHandler)
      && drag.moved
      && !drag.blocked
      && !layoutsEqual(drag.origin, drag.current);
    if (shouldSave && saveHandler) {
      await saveHandler(drag.elementId, drag.current);
    }
    setDrafts((current) => {
      const next = { ...current };
      delete next[drag.key];
      return next;
    });
  }

  if (entries.length === 0) {
    return null;
  }

  if (preview) {
    return (
      <div className={className}>
        <div className={cn("grid grid-cols-3 gap-4", visibleEntries.length === 1 && "mx-auto max-w-sm grid-cols-1")}>
          {visibleEntries.map((entry, index) => {
            if (entry.bed.elementType !== "bed") {
              return null;
            }
            const bed = entry.bed.source;
            const selected = selectedBedId === bed.id;
            const plantCount = bed.plants.length;
            const number = bedNumbers.get(bed.id) ?? index + 1;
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
                  "absolute left-3 top-3 z-20 flex h-7 min-w-7 items-center justify-center rounded-full border px-2 text-xs font-semibold",
                  selected ? "border-forest bg-forest text-white" : "border-line bg-white text-forest",
                )}>
                  {number}
                </span>
                {selected && (
                  <span className="absolute right-3 top-3 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-forest text-white">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                <div className="aspect-[240/150] w-full">
                  <BedSurface bed={bed} layout={entry.layout} showName={false} />
                </div>
                <span className="block truncate px-2 pb-1 pt-2 text-center text-xs font-medium text-ink" title={bed.name}>
                  {bed.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <p id="bed-plan-instructions" className="mb-3 text-xs font-medium uppercase tracking-[0.12em] text-muted">
        {arranging
          ? "Element auswählen und mit den Griffen ziehen"
          : `Schematische Ansicht${gridCellSizeCm ? ` · 1 Feld = ${gridCellSizeCm} cm` : ""}`}
      </p>
      <div className="overflow-hidden rounded-[10px] border border-line bg-white/35 p-2 sm:p-3">
        <div className="relative">
          <div
            className="pointer-events-none absolute inset-0 grid auto-rows-[72px] gap-1 sm:auto-rows-[96px] sm:gap-2"
            style={{ gridTemplateColumns: `repeat(${BED_GRID_COLUMNS}, minmax(0, 1fr))` }}
            aria-hidden="true"
          >
            {Array.from({ length: rowCount * BED_GRID_COLUMNS }, (_, index) => (
              <div key={index} className="rounded-[6px] border border-line/45 bg-paper/35" />
            ))}
          </div>
          <div
            ref={gridRef}
            className="relative grid auto-rows-[72px] gap-1 sm:auto-rows-[96px] sm:gap-2"
            style={{ gridTemplateColumns: `repeat(${BED_GRID_COLUMNS}, minmax(0, 1fr))` }}
            role="group"
            aria-label="Beetraster"
            aria-describedby="bed-plan-instructions"
          >
            {entries.map((entry) => {
              const element = entry.bed;
              const bed = element.elementType === "bed" ? element.source : null;
              const path = element.elementType === "path" ? element.source : null;
              const id = element.source.id;
              const name = element.source.name;
              const key = entryKey(entry);
              const selected = bed ? selectedBedId === id : selectedPathId === id;
              const plantCount = bed?.plants.length ?? 0;
              const showHandles = arranging && selected;
              return (
                <div
                  key={key}
                  className={cn("relative min-w-0", collisionId === key && "z-20 rounded-[8px] ring-2 ring-terracotta")}
                  style={{
                    gridColumn: `${entry.layout.layoutX + 1} / span ${entry.layout.layoutWidth}`,
                    gridRow: `${entry.layout.layoutY + 1} / span ${entry.layout.layoutHeight}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => bed ? onSelect(id) : onSelectPath?.(id)}
                    aria-pressed={selected}
                    aria-label={bed
                      ? `Beet ${bedNumbers.get(id)}, ${name}, ${plantCount} ${plantCount === 1 ? "Pflanze" : "Pflanzen"}`
                      : `Weg ${name}`}
                    className="group relative block h-full w-full min-w-0 rounded-[8px] text-left"
                  >
                    {bed ? (
                      <BedSurface
                        bed={bed}
                        layout={entry.layout}
                        className={cn(
                          "transition-shadow group-hover:ring-2 group-hover:ring-line",
                          selected && "ring-2 ring-forest ring-offset-2",
                          showHandles && "opacity-70",
                        )}
                      />
                    ) : path ? (
                      <PathSurface
                        path={path}
                        layout={entry.layout}
                        gridCellSizeCm={gridCellSizeCm}
                        className={cn(
                          "transition-shadow group-hover:ring-2 group-hover:ring-line",
                          selected && "ring-2 ring-forest ring-offset-2",
                          showHandles && "opacity-70",
                        )}
                      />
                    ) : null}
                    {bed && !showHandles && (
                      <span className={cn(
                        "absolute left-1 top-1 z-20 flex h-6 min-w-6 items-center justify-center rounded-full border px-1 text-[10px] font-semibold",
                        selected ? "border-forest bg-forest text-white" : "border-line bg-white text-forest",
                      )}>
                        {bedNumbers.get(id)}
                      </span>
                    )}
                    {selected && !arranging && (
                      <span className="absolute right-1 top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-forest text-white">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="sr-only">{bed
                      ? `Pflanzen: ${bed.plants.map((plant) => plant.name).join(", ") || "keine"}`
                      : `Weg mit Belag ${path?.surface ?? ""}`}</span>
                  </button>
                  {showHandles && (
                    <>
                      <button
                        type="button"
                        className="absolute right-0 top-0 z-30 flex h-11 w-11 cursor-grab items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm touch-none active:cursor-grabbing disabled:opacity-50"
                        aria-label={bed ? `${name} verschieben` : `Weg ${name} verschieben`}
                        title="Element verschieben"
                        disabled={Boolean(layoutSavingId)}
                        onPointerDown={(event) => startDrag(event, entry, "move")}
                        onPointerMove={updateDrag}
                        onPointerUp={(event) => void finishDrag(event, true)}
                        onPointerCancel={(event) => void finishDrag(event, false)}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Move className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="absolute bottom-0 right-0 z-30 flex h-11 w-11 cursor-nwse-resize items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm touch-none disabled:opacity-50"
                        aria-label={bed ? `${name} vergrößern oder verkleinern` : `Weg ${name} vergrößern oder verkleinern`}
                        title="Elementgröße ändern"
                        disabled={Boolean(layoutSavingId)}
                        onPointerDown={(event) => startDrag(event, entry, "resize")}
                        onPointerMove={updateDrag}
                        onPointerUp={(event) => void finishDrag(event, true)}
                        onPointerCancel={(event) => void finishDrag(event, false)}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Expand className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {compactList && (
        <ul className="mt-5 divide-y divide-line border-y border-line" aria-label="Kompakte Elementliste">
          {entries.map((entry) => {
            const element = entry.bed;
            const bed = element.elementType === "bed" ? element.source : null;
            const path = element.elementType === "path" ? element.source : null;
            const id = element.source.id;
            const selected = bed ? selectedBedId === id : selectedPathId === id;
            return (
              <li key={entryKey(entry)}>
                <button
                  type="button"
                  onClick={() => bed ? onSelect(id) : onSelectPath?.(id)}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 px-2 py-2 text-left text-sm hover:bg-white",
                    selected && "bg-sage-light font-semibold",
                  )}
                  aria-pressed={selected}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-xs">
                    {bed ? bedNumbers.get(id) : <Route className="h-3.5 w-3.5" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{element.source.name}</span>
                  <span className="shrink-0 text-xs text-muted">{bed ? `${bed.plants.length} Pflanzen` : path?.surface}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
