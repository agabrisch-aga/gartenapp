"use client";

import { Check, Expand, Move, RotateCw, Route } from "lucide-react";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { BedSurface } from "@/components/garden/bed-surface";
import { PathSurface } from "@/components/garden/path-surface";
import {
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  BED_MAX_HEIGHT,
  BED_MIN_WIDTH,
  PATH_MAX_HEIGHT,
  PATH_MIN_WIDTH,
  getLayoutFootprint,
  layoutsEqual,
  moveBedLayout,
  rectanglesOverlap,
  resizeBedLayout,
  rotateBedLayout,
  type BedLayout,
} from "@/lib/bed-layout";
import { formatGridLength, getGardenPlanEntries, type GardenPlanEntry } from "@/lib/garden-plan-layout";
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
  gridRows?: number;
  showFullGrid?: boolean;
  onLayoutChange?: (bedId: string, layout: BedLayout) => Promise<void>;
  onPathLayoutChange?: (pathId: string, layout: BedLayout) => Promise<void>;
};

type DragState = {
  key: string;
  elementType: "bed" | "path";
  elementId: string;
  mode: "move" | "resize" | "rotate";
  pointerId: number;
  startClientX: number;
  startClientY: number;
  centerX: number;
  centerY: number;
  startAngle: number;
  origin: BedLayout;
  current: BedLayout;
  cellWidth: number;
  rowHeight: number;
  gap: number;
  moved: boolean;
  blocked: boolean;
  rotationBlocked: boolean;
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
  gridRows = BED_GRID_MAX_ROWS,
  showFullGrid = false,
  onLayoutChange,
  onPathLayoutChange,
}: BedPlanProps) {
  const baseEntries = getGardenPlanEntries(beds, paths, gridRows);
  const [drafts, setDrafts] = useState<Record<string, BedLayout>>({});
  const [collisionId, setCollisionId] = useState<string | null>(null);
  const [rotationBlockedId, setRotationBlockedId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const entries = baseEntries
    .map((entry) => {
      const key = entryKey(entry);
      const draft = drafts[key];
      return draft ? { ...entry, layout: draft } : entry;
    })
    .sort((a, b) => {
      const footprintA = getLayoutFootprint(a.layout);
      const footprintB = getLayoutFootprint(b.layout);
      return footprintA.layoutY - footprintB.layoutY
        || footprintA.layoutX - footprintB.layoutX
        || a.bed.source.name.localeCompare(b.bed.source.name, "de");
    });
  const bedEntries = entries.filter((entry) => entry.bed.elementType === "bed");
  const bedNumbers = new Map(bedEntries.map((entry, index) => [entry.bed.source.id, index + 1] as const));
  const visibleEntries = preview ? bedEntries.slice(0, 3) : entries;
  const rowCount = Math.max(showFullGrid ? gridRows : 2, ...entries.map((entry) => {
    const footprint = getLayoutFootprint(entry.layout);
    return footprint.layoutY + footprint.layoutHeight;
  }));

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
    if (entry.bed.elementType === "bed" && selectedBedId !== entry.bed.source.id) {
      onSelect(entry.bed.source.id);
    } else if (entry.bed.elementType === "path" && selectedPathId !== entry.bed.source.id) {
      onSelectPath?.(entry.bed.source.id);
    }
    event.preventDefault();
    event.stopPropagation();
    const desktop = window.matchMedia("(min-width: 640px)").matches;
    const gap = desktop ? 8 : 4;
    const rowHeight = desktop ? 96 : 72;
    const cellWidth = (bounds.width - gap * (BED_GRID_COLUMNS - 1)) / BED_GRID_COLUMNS;
    const footprint = getLayoutFootprint(entry.layout);
    const centerX = bounds.left + entry.layout.layoutX * (cellWidth + gap)
      + (footprint.layoutWidth * (cellWidth + gap) - gap) / 2;
    const centerY = bounds.top + entry.layout.layoutY * (rowHeight + gap)
      + (footprint.layoutHeight * (rowHeight + gap) - gap) / 2;
    const startAngle = Math.atan2(event.clientY - centerY, event.clientX - centerX);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      key: entryKey(entry),
      elementType: entry.bed.elementType,
      elementId: entry.bed.source.id,
      mode,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      centerX,
      centerY,
      startAngle,
      origin: entry.layout,
      current: entry.layout,
      cellWidth,
      rowHeight,
      gap,
      moved: false,
      blocked: false,
      rotationBlocked: false,
    };
    setCollisionId(null);
    setRotationBlockedId(null);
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
    const angle = Math.atan2(event.clientY - drag.centerY, event.clientX - drag.centerX);
    const angleDelta = ((angle - drag.startAngle) * 180 / Math.PI + 540) % 360 - 180;
    const rotationSteps = Math.round(angleDelta / 90);
    const candidate = drag.mode === "move"
      ? moveBedLayout(drag.origin, deltaX, deltaY, gridRows)
      : drag.mode === "resize"
        ? resizeBedLayout(
          drag.origin,
          deltaX,
          deltaY,
          drag.elementType === "path" ? PATH_MIN_WIDTH : BED_MIN_WIDTH,
          drag.elementType === "path" ? PATH_MAX_HEIGHT : BED_MAX_HEIGHT,
          gridRows,
        )
        : rotateBedLayout(drag.origin, rotationSteps, gridRows);
    const rotationBlocked = drag.mode === "rotate"
      && rotationSteps % 2 !== 0
      && layoutsEqual(drag.origin, candidate);
    if (rotationBlocked) {
      drag.blocked = true;
      drag.rotationBlocked = true;
      setCollisionId(null);
      setRotationBlockedId(drag.key);
      return;
    }
    const collides = entries.some((entry) => entryKey(entry) !== drag.key
      && rectanglesOverlap(entry.layout, candidate));
    if (collides) {
      drag.blocked = true;
      drag.rotationBlocked = false;
      setRotationBlockedId(null);
      setCollisionId(drag.key);
      return;
    }

    drag.blocked = false;
    drag.rotationBlocked = false;
    setRotationBlockedId(null);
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
    setCollisionId(commit && drag.blocked && !drag.rotationBlocked ? drag.key : null);
    if (!commit) {
      setRotationBlockedId(null);
    }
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

  async function commitRotation(entry: GardenPlanEntry) {
    if (entry.bed.elementType !== "bed" || !onLayoutChange || layoutSavingId) {
      return;
    }
    const key = entryKey(entry);
    const candidate = rotateBedLayout(entry.layout, 1, gridRows);
    if (layoutsEqual(entry.layout, candidate)) {
      setCollisionId(null);
      setRotationBlockedId(key);
      return;
    }
    const collides = entries.some((other) => entryKey(other) !== key
      && rectanglesOverlap(other.layout, candidate));
    if (collides) {
      setRotationBlockedId(null);
      setCollisionId(key);
      return;
    }
    setRotationBlockedId(null);
    setCollisionId(null);
    await onLayoutChange(entry.bed.source.id, candidate);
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
            const footprint = getLayoutFootprint(entry.layout);
            const previewRatio = Math.min(2, Math.max(0.75, footprint.layoutWidth / footprint.layoutHeight));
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
                <div
                  className="w-full"
                  style={{ aspectRatio: `${previewRatio}` }}
                >
                  <BedSurface bed={bed} layout={entry.layout} showName={false} />
                </div>
                <span
                  className="block truncate px-2 pb-1 pt-2 text-center text-xs font-medium text-ink"
                  title={`${bed.name}: ${footprint.layoutWidth} × ${footprint.layoutHeight} Rasterfelder`}
                >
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
          ? "Fläche ziehen = verschieben · Ecke ziehen = skalieren · Drehgriff = 90°-Schritte"
          : `Schematische Ansicht${gridCellSizeCm ? ` · 1 Feld = ${formatGridLength(1, gridCellSizeCm)}` : ""}`}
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
              const footprint = getLayoutFootprint(entry.layout);
              return (
                <div
                  key={key}
                  className={cn("relative min-w-0", (collisionId === key || rotationBlockedId === key) && "z-20 rounded-[8px] ring-2 ring-terracotta")}
                  style={{
                    gridColumn: `${footprint.layoutX + 1} / span ${footprint.layoutWidth}`,
                    gridRow: `${footprint.layoutY + 1} / span ${footprint.layoutHeight}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={(event) => {
                      if (!arranging || event.detail === 0) {
                        if (bed) {
                          onSelect(id);
                        } else {
                          onSelectPath?.(id);
                        }
                      }
                    }}
                    aria-pressed={selected}
                    aria-label={bed
                      ? `Beet ${bedNumbers.get(id)}, ${name}, ${plantCount} ${plantCount === 1 ? "Pflanze" : "Pflanzen"}`
                      : `Weg ${name}`}
                    className={cn(
                      "group relative block h-full w-full min-w-0 rounded-[8px] text-left",
                      arranging && "cursor-grab touch-none active:cursor-grabbing",
                      layoutSavingId && "cursor-wait",
                    )}
                    onPointerDown={(event) => startDrag(event, entry, "move")}
                    onPointerMove={updateDrag}
                    onPointerUp={(event) => void finishDrag(event, true)}
                    onPointerCancel={(event) => void finishDrag(event, false)}
                  >
                    {bed ? (
                      <BedSurface
                        bed={bed}
                        layout={entry.layout}
                        className={cn(
                          "transition-shadow group-hover:ring-2 group-hover:ring-line",
                          selected && "ring-2 ring-forest ring-offset-2",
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
                      <span
                        className="pointer-events-none absolute right-1 top-1 z-30 hidden h-8 w-8 items-center justify-center rounded-full border border-line bg-white/90 text-forest shadow-sm sm:flex"
                        title="Zum Verschieben die Elementfläche ziehen"
                      >
                        <Move className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {bed && (
                        <button
                          type="button"
                          className="absolute left-1 top-1 z-30 flex h-12 w-12 cursor-alias items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm touch-none hover:bg-sage-light disabled:opacity-50"
                          aria-label={`${name} in 90°-Schritten drehen`}
                          title="Drehgriff ziehen oder mit Enter um 90° drehen"
                          disabled={Boolean(layoutSavingId)}
                          onPointerDown={(event) => startDrag(event, entry, "rotate")}
                          onPointerMove={updateDrag}
                          onPointerUp={(event) => void finishDrag(event, true)}
                          onPointerCancel={(event) => void finishDrag(event, false)}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (event.detail === 0) {
                              void commitRotation(entry);
                            }
                          }}
                        >
                          <RotateCw className="h-5 w-5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="absolute bottom-1 right-1 z-30 flex h-12 w-12 cursor-nwse-resize items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm touch-none hover:bg-sage-light disabled:opacity-50"
                        aria-label={bed ? `${name} vergrößern oder verkleinern` : `Weg ${name} vergrößern oder verkleinern`}
                        title="Elementgröße ändern"
                        disabled={Boolean(layoutSavingId)}
                        onPointerDown={(event) => startDrag(event, entry, "resize")}
                        onPointerMove={updateDrag}
                        onPointerUp={(event) => void finishDrag(event, true)}
                        onPointerCancel={(event) => void finishDrag(event, false)}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Expand className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {collisionId && (
        <p role="alert" className="mt-3 rounded-[8px] bg-terracotta-light p-3 text-sm text-terracotta-dark">
          Die Bewegung wurde nicht gespeichert, weil sich die Elemente überlappen würden.
        </p>
      )}

      {rotationBlockedId && (
        <p role="alert" className="mt-3 rounded-[8px] bg-terracotta-light p-3 text-sm text-terracotta-dark">
          Die Drehung wurde nicht gespeichert, weil das gedrehte Beet nicht vollständig in das Raster passt.
        </p>
      )}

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
