"use client";

import { Check, Expand, Move } from "lucide-react";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { BedSurface } from "@/components/garden/bed-surface";
import {
  BED_GRID_COLUMNS,
  getBedLayoutEntries,
  layoutsEqual,
  moveBedLayout,
  rectanglesOverlap,
  resizeBedLayout,
  type BedLayout,
} from "@/lib/bed-layout";
import { cn } from "@/lib/utils";
import type { BedWithPlants } from "@/types";

type BedPlanProps = {
  beds: BedWithPlants[];
  selectedBedId?: string | null;
  onSelect: (bedId: string) => void;
  preview?: boolean;
  compactList?: boolean;
  className?: string;
  arranging?: boolean;
  layoutSavingId?: string | null;
  onLayoutChange?: (bedId: string, layout: BedLayout) => Promise<void>;
};

type DragState = {
  bedId: string;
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

export function BedPlan({
  beds,
  selectedBedId,
  onSelect,
  preview = false,
  compactList = false,
  className,
  arranging = false,
  layoutSavingId = null,
  onLayoutChange,
}: BedPlanProps) {
  const baseEntries = getBedLayoutEntries(beds);
  const [drafts, setDrafts] = useState<Record<string, BedLayout>>({});
  const [collisionId, setCollisionId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const entries = baseEntries
    .map((entry) => drafts[entry.bed.id] ? { ...entry, layout: drafts[entry.bed.id] } : entry)
    .sort((a, b) => a.layout.layoutY - b.layout.layoutY
      || a.layout.layoutX - b.layout.layoutX
      || a.bed.name.localeCompare(b.bed.name, "de"));
  const visibleEntries = preview ? entries.slice(0, 3) : entries;
  const rowCount = Math.max(2, ...entries.map((entry) => entry.layout.layoutY + entry.layout.layoutHeight));

  function startDrag(
    event: ReactPointerEvent<HTMLButtonElement>,
    bedId: string,
    layout: BedLayout,
    mode: DragState["mode"],
  ) {
    if (!arranging || !onLayoutChange || layoutSavingId || event.button !== 0) {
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
      bedId,
      mode,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origin: layout,
      current: layout,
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
      : resizeBedLayout(drag.origin, deltaX, deltaY);
    const collides = entries.some((entry) => entry.bed.id !== drag.bedId
      && rectanglesOverlap(entry.layout, candidate));
    if (collides) {
      drag.blocked = true;
      setCollisionId(drag.bedId);
      return;
    }

    drag.blocked = false;
    setCollisionId(null);
    if (layoutsEqual(drag.current, candidate)) {
      return;
    }
    drag.current = candidate;
    drag.moved = drag.moved || !layoutsEqual(candidate, drag.origin);
    setDrafts((current) => ({ ...current, [drag.bedId]: candidate }));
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
    const shouldSave = commit
      && Boolean(onLayoutChange)
      && drag.moved
      && !drag.blocked
      && !layoutsEqual(drag.origin, drag.current);
    if (shouldSave && onLayoutChange) {
      await onLayoutChange(drag.bedId, drag.current);
    }
    setDrafts((current) => {
      const next = { ...current };
      delete next[drag.bedId];
      return next;
    });
  }

  if (entries.length === 0) {
    return null;
  }

  if (preview) {
    return (
      <div className={className}>
        <div className={cn(
          "grid gap-4",
          "grid-cols-3",
          visibleEntries.length === 1 && "mx-auto max-w-sm grid-cols-1",
        )}>
          {visibleEntries.map(({ bed, layout }, index) => {
            const selected = selectedBedId === bed.id;
            const plantCount = bed.plants.length;
            return (
              <button
                key={bed.id}
                type="button"
                onClick={() => onSelect(bed.id)}
                aria-pressed={selected}
                aria-label={`Beet ${index + 1}, ${bed.name}, ${plantCount} ${plantCount === 1 ? "Pflanze" : "Pflanzen"}`}
                className={cn(
                  "group relative min-w-0 rounded-[10px] border bg-white/45 p-2 text-left transition-colors hover:bg-white focus-visible:z-10",
                  selected ? "border-forest ring-2 ring-forest/20" : "border-transparent hover:border-line",
                )}
              >
                <span className={cn(
                  "absolute left-3 top-3 z-20 flex h-7 min-w-7 items-center justify-center rounded-full border px-2 text-xs font-semibold",
                  selected ? "border-forest bg-forest text-white" : "border-line bg-white text-forest",
                )}>
                  {index + 1}
                </span>
                {selected && (
                  <span className="absolute right-3 top-3 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-forest text-white">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                <div className="aspect-[240/150] w-full">
                  <BedSurface bed={bed} layout={layout} showName={false} />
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
        {arranging ? "Beet auswählen und mit den Griffen ziehen" : "Schematische Ansicht"}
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
            {entries.map(({ bed, layout }, index) => {
              const selected = selectedBedId === bed.id;
              const plantCount = bed.plants.length;
              const showHandles = arranging && selected;
              return (
                <div
                  key={bed.id}
                  className={cn("relative min-w-0", collisionId === bed.id && "z-20 rounded-[8px] ring-2 ring-terracotta")}
                  style={{
                    gridColumn: `${layout.layoutX + 1} / span ${layout.layoutWidth}`,
                    gridRow: `${layout.layoutY + 1} / span ${layout.layoutHeight}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(bed.id)}
                    aria-pressed={selected}
                    aria-label={`Beet ${index + 1}, ${bed.name}, ${plantCount} ${plantCount === 1 ? "Pflanze" : "Pflanzen"}`}
                    className="group relative block h-full w-full min-w-0 rounded-[8px] text-left"
                  >
                    <BedSurface
                      bed={bed}
                      layout={layout}
                      className={cn(
                        "transition-shadow group-hover:ring-2 group-hover:ring-line",
                        selected && "ring-2 ring-forest ring-offset-2",
                        showHandles && "opacity-70",
                      )}
                    />
                    {!showHandles && (
                      <span className={cn(
                        "absolute left-1 top-1 z-20 flex h-6 min-w-6 items-center justify-center rounded-full border px-1 text-[10px] font-semibold",
                        selected ? "border-forest bg-forest text-white" : "border-line bg-white text-forest",
                      )}>
                        {index + 1}
                      </span>
                    )}
                    {selected && !arranging && (
                      <span className="absolute right-1 top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-forest text-white">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="sr-only">Pflanzen: {bed.plants.map((plant) => plant.name).join(", ") || "keine"}</span>
                  </button>
                  {showHandles && (
                    <>
                      <button
                        type="button"
                        className="absolute right-0 top-0 z-30 flex h-11 w-11 cursor-grab items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm touch-none active:cursor-grabbing disabled:opacity-50"
                        aria-label={`${bed.name} verschieben`}
                        title="Beet verschieben"
                        disabled={Boolean(layoutSavingId)}
                        onPointerDown={(event) => startDrag(event, bed.id, layout, "move")}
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
                        aria-label={`${bed.name} vergrößern oder verkleinern`}
                        title="Beetgröße ändern"
                        disabled={Boolean(layoutSavingId)}
                        onPointerDown={(event) => startDrag(event, bed.id, layout, "resize")}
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
        <ul className="mt-5 divide-y divide-line border-y border-line" aria-label="Kompakte Beetliste">
          {entries.map(({ bed }, index) => (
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
