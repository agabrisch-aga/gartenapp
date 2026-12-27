"use client";

import { Check, Expand, Move, RotateCw, Route, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { BedSurface } from "@/components/garden/bed-surface";
import { GardenObjectSurface } from "@/components/garden/garden-object-surface";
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
import { isDirectContainerRelationship, isLayoutInside } from "@/lib/garden-containers";
import { getGardenObjectIcon, getGardenObjectLabel } from "@/lib/garden-objects";
import { formatGridLength, getGardenPlanEntries, type GardenPlanEntry } from "@/lib/garden-plan-layout";
import { snapLayoutToNeighbors, type AlignmentGuide, type GardenElementType } from "@/lib/garden-plan-editor";
import { DEFAULT_GARDEN_PLAN_ZOOM, GARDEN_PLAN_ZOOM_STEPS, getGardenPlanGridMetrics, getNextGardenPlanZoom } from "@/lib/garden-plan-zoom";
import { cn } from "@/lib/utils";
import type { BedWithPlants, GardenPath } from "@/types";

type BedPlanProps = {
  beds: BedWithPlants[];
  paths?: GardenPath[];
  selectedBedId?: string | null;
  selectedPathId?: string | null;
  selectedObjectId?: string | null;
  onSelect: (bedId: string) => void;
  onSelectPath?: (pathId: string) => void;
  onSelectObject?: (objectId: string) => void;
  preview?: boolean;
  compactList?: boolean;
  className?: string;
  interactionDisabled?: boolean;
  layoutSavingId?: string | null;
  gridCellSizeCm?: number | null;
  gridRows?: number;
  gridColumns?: number;
  showFullGrid?: boolean;
  layoutOverrides?: Record<string, BedLayout>;
  onLayoutChange?: (bedId: string, layout: BedLayout) => Promise<void>;
  onPathLayoutChange?: (pathId: string, layout: BedLayout) => Promise<void>;
  onObjectLayoutChange?: (objectId: string, layout: BedLayout) => Promise<void>;
  onCreateArea?: (layout: BedLayout) => void;
  onClearSelection?: () => void;
};

type DragState = {
  key: string;
  elementType: GardenElementType;
  elementId: string;
  mode: "move" | "resize" | "rotate";
  pointerId: number;
  startClientX: number;
  startClientY: number;
  centerX: number;
  centerY: number;
  startAngle: number;
  origin: BedLayout;
  originLayouts: Record<string, BedLayout>;
  current: BedLayout;
  cellWidth: number;
  rowHeight: number;
  gap: number;
  moved: boolean;
  blocked: boolean;
  rotationBlocked: boolean;
};

type CreationState = {
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  startClientX: number;
  startClientY: number;
  moved: boolean;
};

function entryKey(entry: GardenPlanEntry) {
  return `${entry.bed.elementType}:${entry.bed.source.id}`;
}

export function BedPlan({
  beds,
  paths = [],
  selectedBedId,
  selectedPathId,
  selectedObjectId,
  onSelect,
  onSelectPath,
  onSelectObject,
  preview = false,
  compactList = false,
  className,
  interactionDisabled = false,
  layoutSavingId = null,
  gridCellSizeCm,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  showFullGrid = false,
  layoutOverrides,
  onLayoutChange,
  onPathLayoutChange,
  onObjectLayoutChange,
  onCreateArea,
  onClearSelection,
}: BedPlanProps) {
  const baseEntries = getGardenPlanEntries(beds, paths, gridRows, gridColumns);
  const [drafts, setDrafts] = useState<Record<string, BedLayout>>({});
  const [collisionId, setCollisionId] = useState<string | null>(null);
  const [rotationBlockedId, setRotationBlockedId] = useState<string | null>(null);
  const [guides, setGuides] = useState<AlignmentGuide[]>([]);
  const [activeLabel, setActiveLabel] = useState<{ key: string; text: string } | null>(null);
  const [creationDraft, setCreationDraft] = useState<BedLayout | null>(null);
  const [creationError, setCreationError] = useState<string | null>(null);
  const [creationMode, setCreationMode] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_GARDEN_PLAN_ZOOM);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const creationRef = useRef<CreationState | null>(null);
  const suppressClickRef = useRef<string | null>(null);
  const entries = baseEntries.map((entry) => {
    const key = entryKey(entry);
    const layout = drafts[key] ?? layoutOverrides?.[key] ?? entry.layout;
    return layout === entry.layout ? entry : { ...entry, layout };
  });
  const orderedEntries = [...entries].sort((a, b) => {
    const footprintA = getLayoutFootprint(a.layout);
    const footprintB = getLayoutFootprint(b.layout);
    return footprintA.layoutY - footprintB.layoutY
      || footprintA.layoutX - footprintB.layoutX
      || a.bed.source.name.localeCompare(b.bed.source.name, "de");
  });
  const bedEntries = orderedEntries.filter((entry) => entry.bed.elementType === "bed");
  const bedNumbers = new Map(bedEntries.map((entry, index) => [entry.bed.source.id, index + 1] as const));
  const visibleEntries = preview ? bedEntries.slice(0, 3) : orderedEntries;
  const rowCount = Math.max(showFullGrid ? gridRows : 2, ...entries.map((entry) => {
    const footprint = getLayoutFootprint(entry.layout);
    return footprint.layoutY + footprint.layoutHeight;
  }), creationDraft ? creationDraft.layoutY + creationDraft.layoutHeight : 0);
  const mobileGrid = getGardenPlanGridMetrics(gridColumns, zoom, false);
  const desktopGrid = getGardenPlanGridMetrics(gridColumns, zoom, true);

  function selectEntry(entry: GardenPlanEntry) {
    if (entry.bed.elementType === "bed") {
      onSelect(entry.bed.source.id);
    } else if (entry.bed.elementType === "path") {
      onSelectPath?.(entry.bed.source.id);
    } else {
      onSelectObject?.(entry.bed.source.id);
    }
  }

  function isSelected(entry: GardenPlanEntry) {
    if (entry.bed.elementType === "bed") {
      return selectedBedId === entry.bed.source.id;
    }
    return entry.bed.elementType === "path"
      ? selectedPathId === entry.bed.source.id
      : selectedObjectId === entry.bed.source.id;
  }

  function getSaveHandler(entry: GardenPlanEntry) {
    if (entry.bed.elementType === "bed") {
      return onLayoutChange;
    }
    return entry.bed.elementType === "path" ? onPathLayoutChange : onObjectLayoutChange;
  }

  function getGridMetrics() {
    const bounds = gridRef.current?.getBoundingClientRect();
    if (!bounds) {
      return null;
    }
    const desktop = window.matchMedia("(min-width: 640px)").matches;
    const gap = desktop ? 8 : 4;
    const cellWidth = (bounds.width - gap * (gridColumns - 1)) / gridColumns;
    return { bounds, gap, rowHeight: cellWidth, cellWidth };
  }

  function getCell(clientX: number, clientY: number) {
    const metrics = getGridMetrics();
    if (!metrics) {
      return null;
    }
    const x = Math.max(0, Math.min(gridColumns - 1, Math.floor((clientX - metrics.bounds.left) / (metrics.cellWidth + metrics.gap))));
    const y = Math.max(0, Math.min(gridRows - 1, Math.floor((clientY - metrics.bounds.top) / (metrics.rowHeight + metrics.gap))));
    return { x, y };
  }

  function getAutomaticLayouts(key: string, candidate: BedLayout): Record<string, BedLayout> {
    const current = entries.find((entry) => entryKey(entry) === key);
    if (!current) {
      return {};
    }
    const drag = dragRef.current?.key === key ? dragRef.current : null;
    if (drag && drag.mode !== "move") {
      return {};
    }
    const origin = drag?.origin ?? current.layout;
    const deltaX = candidate.layoutX - origin.layoutX;
    const deltaY = candidate.layoutY - origin.layoutY;
    if (deltaX === 0 && deltaY === 0) {
      return {};
    }
    const originLayouts = drag?.originLayouts ?? Object.fromEntries(entries.map((entry) => [entryKey(entry), entry.layout]));
    return Object.fromEntries(entries.flatMap((entry) => {
      if (!isDirectContainerRelationship(entry.bed, current.bed)) {
        return [];
      }
      const childKey = entryKey(entry);
      const childOrigin = originLayouts[childKey] ?? entry.layout;
      return [[childKey, moveBedLayout(childOrigin, deltaX, deltaY, gridRows, gridColumns)]];
    }));
  }

  function hasCollision(candidate: BedLayout, key: string, allowAutomatic = true) {
    const automatic = allowAutomatic ? getAutomaticLayouts(key, candidate) : {};
    const projected = entries.map((entry) => {
      const entryKeyValue = entryKey(entry);
      if (entryKeyValue === key) {
        return { ...entry, layout: candidate };
      }
      return automatic[entryKeyValue] ? { ...entry, layout: automatic[entryKeyValue] } : entry;
    });
    const current = projected.find((entry) => entryKey(entry) === key);
    if (!current) {
      return true;
    }
    const currentObject = current.bed.elementType === "object" ? current.bed.source : null;
    if (currentObject?.objectType === "plant_sack" && (currentObject.containerBedId || currentObject.containerObjectId)) {
      const parent = projected.find((entry) => isDirectContainerRelationship(current.bed, entry.bed));
      if (!parent) {
        return true;
      }
    }
    return projected.some((other) => {
      if (entryKey(other) === key) {
        return false;
      }
      const currentIsChild = isDirectContainerRelationship(current.bed, other.bed);
      const otherIsChild = isDirectContainerRelationship(other.bed, current.bed);
      if (currentIsChild && !isLayoutInside(current.layout, other.layout)) {
        return true;
      }
      if (otherIsChild && !isLayoutInside(other.layout, current.layout)) {
        return true;
      }
      return !currentIsChild && !otherIsChild && rectanglesOverlap(other.layout, current.layout);
    });
  }

  function startDrag(
    event: ReactPointerEvent<HTMLButtonElement>,
    entry: GardenPlanEntry,
    mode: DragState["mode"],
  ) {
    const saveHandler = getSaveHandler(entry);
    if (!saveHandler || interactionDisabled || layoutSavingId || event.button !== 0 || dragRef.current || creationRef.current) {
      return;
    }
    suppressClickRef.current = null;
    const selected = isSelected(entry);
    if (event.pointerType === "touch" && !selected) {
      selectEntry(entry);
      return;
    }
    const metrics = getGridMetrics();
    if (!metrics) {
      return;
    }
    if (!selected) {
      selectEntry(entry);
    }
    event.preventDefault();
    event.stopPropagation();
    const { bounds, gap, rowHeight, cellWidth } = metrics;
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
      originLayouts: Object.fromEntries(entries.map((item) => [entryKey(item), item.layout])),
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
    setGuides([]);
    setActiveLabel(null);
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
    let candidate: BedLayout;
    let rawMove: BedLayout | null = null;
    let nextGuides: AlignmentGuide[] = [];
    if (drag.mode === "move") {
      rawMove = moveBedLayout(drag.origin, deltaX, deltaY, gridRows, gridColumns);
      const snapped = snapLayoutToNeighbors(
        rawMove,
        entries.filter((entry) => entryKey(entry) !== drag.key).map((entry) => entry.layout),
        gridRows,
        1,
        gridColumns,
      );
      candidate = snapped.layout;
      nextGuides = snapped.guides;
      if (hasCollision(candidate, drag.key) && !layoutsEqual(candidate, rawMove) && !hasCollision(rawMove, drag.key)) {
        candidate = rawMove;
        nextGuides = [];
      }
    } else if (drag.mode === "resize") {
      candidate = resizeBedLayout(
        drag.origin,
        deltaX,
        deltaY,
        drag.elementType === "path" ? PATH_MIN_WIDTH : BED_MIN_WIDTH,
        drag.elementType === "path" ? PATH_MAX_HEIGHT : BED_MAX_HEIGHT,
        gridRows,
        gridColumns,
      );
    } else {
      candidate = rotateBedLayout(drag.origin, rotationSteps, gridRows, gridColumns);
    }
    const rotationBlocked = drag.mode === "rotate"
      && rotationSteps % 2 !== 0
      && layoutsEqual(drag.origin, candidate);
    if (rotationBlocked) {
      drag.blocked = true;
      drag.rotationBlocked = true;
      setCollisionId(null);
      setRotationBlockedId(drag.key);
      setGuides([]);
      return;
    }
    if (hasCollision(candidate, drag.key)) {
      drag.blocked = true;
      drag.rotationBlocked = false;
      setRotationBlockedId(null);
      setCollisionId(drag.key);
      setGuides([]);
      return;
    }

    drag.blocked = false;
    drag.rotationBlocked = false;
    setRotationBlockedId(null);
    setCollisionId(null);
    setGuides(nextGuides);
    const footprint = getLayoutFootprint(candidate);
    setActiveLabel({
      key: drag.key,
      text: `${footprint.layoutWidth} × ${footprint.layoutHeight} Felder${gridCellSizeCm ? ` · ${formatGridLength(footprint.layoutWidth, gridCellSizeCm)} × ${formatGridLength(footprint.layoutHeight, gridCellSizeCm)}` : ""}`,
    });
    if (layoutsEqual(drag.current, candidate)) {
      return;
    }
    drag.current = candidate;
    drag.moved = drag.moved || !layoutsEqual(candidate, drag.origin);
    setDrafts((current) => ({ ...current, ...getAutomaticLayouts(drag.key, candidate), [drag.key]: candidate }));
  }

  async function finishDrag(event: ReactPointerEvent<HTMLButtonElement>, commit: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const automaticKeys = Object.keys(getAutomaticLayouts(drag.key, drag.current));
    dragRef.current = null;
    setGuides([]);
    setActiveLabel(null);
    if (drag.moved && drag.mode !== "resize") {
      suppressClickRef.current = drag.key;
    }
    setCollisionId(commit && drag.blocked && !drag.rotationBlocked ? drag.key : null);
    if (!commit) {
      setRotationBlockedId(null);
    }
    const saveHandler = drag.elementType === "bed"
      ? onLayoutChange
      : drag.elementType === "path"
        ? onPathLayoutChange
        : onObjectLayoutChange;
    const shouldSave = commit
      && Boolean(saveHandler)
      && drag.moved
      && !drag.blocked
      && !layoutsEqual(drag.origin, drag.current);
    try {
      if (shouldSave && saveHandler) {
        await saveHandler(drag.elementId, drag.current);
      }
    } finally {
      setDrafts((current) => {
        const next = { ...current };
        for (const key of [drag.key, ...automaticKeys]) {
          delete next[key];
        }
        return next;
      });
    }
  }

  async function commitRotation(entry: GardenPlanEntry) {
    const saveHandler = getSaveHandler(entry);
    if (entry.bed.elementType === "path" || !saveHandler || layoutSavingId || interactionDisabled) {
      return;
    }
    const key = entryKey(entry);
    const candidate = rotateBedLayout(entry.layout, 1, gridRows, gridColumns);
    if (layoutsEqual(entry.layout, candidate)) {
      setCollisionId(null);
      setRotationBlockedId(key);
      return;
    }
    if (hasCollision(candidate, key, false)) {
      setRotationBlockedId(null);
      setCollisionId(key);
      return;
    }
    setRotationBlockedId(null);
    setCollisionId(null);
    await saveHandler(entry.bed.source.id, candidate);
  }

  function startCreation(event: ReactPointerEvent<HTMLDivElement>) {
    if (!onCreateArea || interactionDisabled || layoutSavingId || event.button !== 0 || dragRef.current || creationRef.current) {
      return;
    }
    if (event.pointerType === "touch" && !creationMode) {
      return;
    }
    if ((event.target as HTMLElement).closest("[data-plan-element]")) {
      return;
    }
    const cell = getCell(event.clientX, event.clientY);
    if (!cell) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    creationRef.current = {
      pointerId: event.pointerId,
      startX: cell.x,
      startY: cell.y,
      currentX: cell.x,
      currentY: cell.y,
      startClientX: event.clientX,
      startClientY: event.clientY,
      moved: false,
    };
    setCreationError(null);
    setCreationDraft({ layoutX: cell.x, layoutY: cell.y, layoutWidth: 1, layoutHeight: 1 });
  }

  function updateCreation(event: ReactPointerEvent<HTMLDivElement>) {
    const creation = creationRef.current;
    if (!creation || creation.pointerId !== event.pointerId) {
      return;
    }
    const cell = getCell(event.clientX, event.clientY);
    if (!cell) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    creation.currentX = cell.x;
    creation.currentY = cell.y;
    creation.moved = creation.moved
      || cell.x !== creation.startX
      || cell.y !== creation.startY
      || Math.abs(event.clientX - creation.startClientX) > 5
      || Math.abs(event.clientY - creation.startClientY) > 5;
    setCreationDraft({
      layoutX: Math.min(creation.startX, cell.x),
      layoutY: Math.min(creation.startY, cell.y),
      layoutWidth: Math.abs(cell.x - creation.startX) + 1,
      layoutHeight: Math.abs(cell.y - creation.startY) + 1,
    });
  }

  function finishCreation(event: ReactPointerEvent<HTMLDivElement>, commit: boolean) {
    const creation = creationRef.current;
    if (!creation || creation.pointerId !== event.pointerId) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    creationRef.current = null;
    setCreationMode(false);
    const layout = {
      layoutX: Math.min(creation.startX, creation.currentX),
      layoutY: Math.min(creation.startY, creation.currentY),
      layoutWidth: Math.abs(creation.currentX - creation.startX) + 1,
      layoutHeight: Math.abs(creation.currentY - creation.startY) + 1,
    };
    setCreationDraft(null);
    if (!commit) {
      return;
    }
    if (!creation.moved) {
      onClearSelection?.();
      return;
    }
    if (entries.some((entry) => rectanglesOverlap(entry.layout, layout))) {
      setCreationError("Die aufgezogene Fläche überschneidet ein vorhandenes Element. Bitte ziehe eine freie Fläche auf.");
      return;
    }
    setCreationError(null);
    onCreateArea?.(layout);
  }

  if (entries.length === 0 && !onCreateArea) {
    return null;
  }

  if (preview) {
    return (
      <div className={className}>
        <div className={cn(
          "grid gap-2 min-[430px]:gap-3",
          visibleEntries.length === 1 ? "mx-auto max-w-sm grid-cols-1" : "grid-cols-1 min-[430px]:grid-cols-3",
        )}>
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
                  "group relative flex min-w-0 items-center overflow-hidden rounded-[14px] border bg-[#fbfcfa] text-left transition-colors hover:bg-sage-light/40 focus-visible:z-10 min-[430px]:block",
                  selected ? "border-forest ring-2 ring-forest/20" : "border-line hover:border-forest/20",
                )}
              >
                <span className={cn(
                  "absolute left-3 top-3 z-20 flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 text-[10px] font-semibold",
                  selected ? "border-forest bg-forest text-white" : "border-line bg-white text-forest",
                )}>
                  {number}
                </span>
                {selected && (
                  <span className="absolute right-3 top-3 z-20 hidden h-6 w-6 items-center justify-center rounded-full bg-forest text-white min-[430px]:flex">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
                <div className="block w-28 shrink-0 bg-sage-light p-2 min-[430px]:w-full">
                  <div className="block w-full" style={{ aspectRatio: `${previewRatio}` }}>
                    <BedSurface bed={bed} layout={entry.layout} showName={false} />
                  </div>
                </div>
                <div className="block min-w-0 flex-1 p-3 min-[430px]:flex-none" title={`${bed.name}: ${footprint.layoutWidth} × ${footprint.layoutHeight} Rasterfelder`}>
                  <strong className="block truncate text-xs font-semibold text-ink">{bed.name}</strong>
                  <span className="mt-1 block truncate text-[10px] text-muted">
                    {plantCount} {plantCount === 1 ? "Pflanze" : "Pflanzen"}{bed.sunExposure ? ` · ${bed.sunExposure}` : ""}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("min-w-0 max-w-full", className)}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <p id="bed-plan-instructions" className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
          Ziehen = verschieben · Ecke = Größe · Drehgriff = 90° · Freie Fläche aufziehen = neu anlegen
          {gridCellSizeCm ? ` · 1 Feld = ${formatGridLength(1, gridCellSizeCm)}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1" role="group" aria-label="Beetplan-Zoom">
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-line bg-white/60 text-forest hover:bg-sage-light disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Beetplan verkleinern"
              title="Beetplan verkleinern"
              disabled={zoom === GARDEN_PLAN_ZOOM_STEPS[0]}
              onClick={() => setZoom((current) => getNextGardenPlanZoom(current, -1))}
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <output className="min-w-14 text-center text-xs font-semibold text-forest" aria-live="polite" aria-label="Aktuelle Zoomstufe" title="Zoom ändert nur die Darstellung, nicht die 25-cm-Rastereinheit">
              {Math.round(zoom * 100)} %
            </output>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-line bg-white/60 text-forest hover:bg-sage-light disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Beetplan vergrößern"
              title="Beetplan vergrößern"
              disabled={zoom === GARDEN_PLAN_ZOOM_STEPS[GARDEN_PLAN_ZOOM_STEPS.length - 1]}
              onClick={() => setZoom((current) => getNextGardenPlanZoom(current, 1))}
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {onCreateArea && !interactionDisabled && (
            <button
              type="button"
              className={cn(
                "min-h-11 shrink-0 rounded-[8px] border px-3 text-xs font-semibold",
                creationMode ? "border-forest bg-forest text-white" : "border-line bg-white/60 text-forest",
              )}
              aria-pressed={creationMode}
              onClick={() => {
                setCreationMode((current) => !current);
                setCreationError(null);
              }}
            >
              {creationMode ? "Aufziehen beenden" : "Fläche aufziehen"}
            </button>
          )}
        </div>
      </div>
      <div className="min-w-0 max-w-full overflow-x-auto overflow-y-hidden rounded-[10px] border border-line bg-white/35 p-2 sm:p-3">
        <div
          className="relative mx-auto w-[var(--bed-plan-grid-min-width)] [--bed-plan-cell-size:var(--bed-plan-cell-size-mobile)] sm:w-[var(--bed-plan-grid-min-width-desktop)] sm:[--bed-plan-cell-size:var(--bed-plan-cell-size-desktop)]"
          style={{
            "--bed-plan-cell-size-mobile": `${mobileGrid.cellWidth}px`,
            "--bed-plan-cell-size-desktop": `${desktopGrid.cellWidth}px`,
            "--bed-plan-grid-min-width": `${mobileGrid.gridWidth}px`,
            "--bed-plan-grid-min-width-desktop": `${desktopGrid.gridWidth}px`,
          } as CSSProperties}
        >
          <div
            className="pointer-events-none absolute inset-0 grid gap-1 sm:gap-2"
            style={{
              gridTemplateColumns: `repeat(${gridColumns}, var(--bed-plan-cell-size))`,
              gridTemplateRows: `repeat(${rowCount}, var(--bed-plan-cell-size))`,
            }}
            aria-hidden="true"
          >
            {Array.from({ length: rowCount * gridColumns }, (_, index) => (
              <div key={index} className="rounded-[6px] border border-line/45 bg-paper/35" />
            ))}
          </div>
          <div
            ref={gridRef}
            className={cn(
              "relative grid gap-1 sm:gap-2",
              onCreateArea && !interactionDisabled && "cursor-crosshair",
            )}
            style={{
              gridTemplateColumns: `repeat(${gridColumns}, var(--bed-plan-cell-size))`,
              gridTemplateRows: `repeat(${rowCount}, var(--bed-plan-cell-size))`,
              touchAction: onCreateArea && !interactionDisabled ? (creationMode ? "none" : "pan-x pan-y") : undefined,
            }}
            role="group"
            aria-label="Beetraster"
            aria-describedby="bed-plan-instructions"
            onPointerDown={startCreation}
            onPointerMove={updateCreation}
            onPointerUp={(event) => finishCreation(event, true)}
            onPointerCancel={(event) => finishCreation(event, false)}
          >
            {entries.map((entry) => {
              const element = entry.bed;
              const bed = element.elementType === "bed" ? element.source : null;
              const path = element.elementType === "path" ? element.source : null;
              const object = element.elementType === "object" ? element.source : null;
              const id = element.source.id;
              const name = element.source.name;
              const key = entryKey(entry);
              const selected = isSelected(entry);
              const saveHandler = getSaveHandler(entry);
              const interactive = Boolean(saveHandler) && !interactionDisabled && !layoutSavingId;
              const plantCount = bed?.plants.length ?? 0;
              const footprint = getLayoutFootprint(entry.layout);
              const smallBed = Boolean((bed || object) && (footprint.layoutWidth === 1 || footprint.layoutHeight === 1));
              const showHandles = selected && interactive && !smallBed;
              return (
                <div
                  key={key}
                  data-plan-element
                  className={cn("relative min-w-0", (collisionId === key || rotationBlockedId === key) && "z-20 rounded-[8px] ring-2 ring-terracotta")}
                  style={{
                    gridColumn: `${footprint.layoutX + 1} / span ${footprint.layoutWidth}`,
                    gridRow: `${footprint.layoutY + 1} / span ${footprint.layoutHeight}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={(event) => {
                      if (suppressClickRef.current === key) {
                        suppressClickRef.current = null;
                        event.preventDefault();
                        return;
                      }
                      selectEntry(entry);
                    }}
                    onKeyDown={(event) => {
                      if (!interactive || !saveHandler || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
                        return;
                      }
                      event.preventDefault();
                      const deltaX = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
                      const deltaY = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                      const candidate = moveBedLayout(entry.layout, deltaX, deltaY, gridRows, gridColumns);
                      if (hasCollision(candidate, key)) {
                        setCollisionId(key);
                        return;
                      }
                      setCollisionId(null);
                      void saveHandler(id, candidate);
                    }}
                    aria-pressed={selected}
                    aria-label={bed
                      ? `Beet ${bedNumbers.get(id)}, ${name}, ${plantCount} ${plantCount === 1 ? "Pflanze" : "Pflanzen"}`
                      : path
                        ? `Weg ${name}`
                        : `${getGardenObjectLabel(object?.objectType)} ${name}`}
                    className={cn(
                      "group relative block h-full w-full min-w-0 rounded-[8px] text-left",
                      interactive && (selected ? "cursor-grab active:cursor-grabbing" : "cursor-grab"),
                      layoutSavingId && "cursor-wait",
                    )}
                    style={{ touchAction: interactive ? (selected ? "none" : "pan-x pan-y") : undefined }}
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
                    ) : object ? (
                      <GardenObjectSurface
                        object={object}
                        layout={entry.layout}
                        className={cn(
                          "transition-shadow group-hover:ring-2 group-hover:ring-line",
                          selected && "ring-2 ring-forest ring-offset-2",
                        )}
                      />
                    ) : null}
                    {bed && !showHandles && !smallBed && (
                      <span className={cn(
                        "absolute left-1 top-1 z-20 flex h-6 min-w-6 items-center justify-center rounded-full border px-1 text-[10px] font-semibold",
                        selected ? "border-forest bg-forest text-white" : "border-line bg-white text-forest",
                      )}>
                        {bedNumbers.get(id)}
                      </span>
                    )}
                    {selected && !showHandles && !smallBed && (
                      <span className="absolute right-1 top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-forest text-white">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="sr-only">{bed
                      ? `Pflanzen: ${bed.plants.map((plant) => plant.name).join(", ") || "keine"}`
                      : path
                        ? `Weg mit Belag ${path.surface}`
                        : `${getGardenObjectLabel(object?.objectType)}${object?.volumeLiters !== null && object ? ` mit ${object.volumeLiters} Litern` : ""}`}</span>
                  </button>
                  {showHandles && (
                    <>
                      <span className="pointer-events-none absolute right-1 top-1 z-30 hidden h-8 w-8 items-center justify-center rounded-full border border-line bg-white/90 text-forest shadow-sm sm:flex" title="Zum Verschieben die Elementfläche ziehen">
                        <Move className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {(bed || object) && (
                        <button
                          type="button"
                          className="absolute left-1 top-1 z-30 flex h-12 w-12 cursor-alias items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm touch-none hover:bg-sage-light disabled:opacity-50"
                          aria-label={`${name} in 90°-Schritten drehen`}
                          title="Drehgriff ziehen oder klicken für 90°"
                          disabled={Boolean(layoutSavingId)}
                          onPointerDown={(event) => startDrag(event, entry, "rotate")}
                          onPointerMove={updateDrag}
                          onPointerUp={(event) => void finishDrag(event, true)}
                          onPointerCancel={(event) => void finishDrag(event, false)}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (suppressClickRef.current === key) {
                              suppressClickRef.current = null;
                              return;
                            }
                            void commitRotation(entry);
                          }}
                        >
                          <RotateCw className="h-5 w-5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="absolute bottom-1 right-1 z-30 flex h-12 w-12 cursor-nwse-resize items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm touch-none hover:bg-sage-light disabled:opacity-50"
                        aria-label={bed || object ? `${name} vergrößern oder verkleinern` : `Weg ${name} vergrößern oder verkleinern`}
                        title="Elementgröße ändern"
                        disabled={Boolean(layoutSavingId)}
                        onPointerDown={(event) => startDrag(event, entry, "resize")}
                        onPointerMove={updateDrag}
                        onPointerUp={(event) => void finishDrag(event, true)}
                        onPointerCancel={(event) => void finishDrag(event, false)}
                        onClick={(event) => {
                          event.stopPropagation();
                          suppressClickRef.current = null;
                        }}
                      >
                        <Expand className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  {activeLabel?.key === key && (
                    <span className="pointer-events-none absolute left-1/2 top-1 z-40 -translate-x-1/2 rounded-full bg-forest px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-white shadow-sm">
                      {activeLabel.text}
                    </span>
                  )}
                </div>
              );
            })}
            {creationDraft && (
              <div
                className="pointer-events-none z-20 rounded-[8px] border-2 border-dashed border-forest bg-forest/10"
                style={{
                  gridColumn: `${creationDraft.layoutX + 1} / span ${creationDraft.layoutWidth}`,
                  gridRow: `${creationDraft.layoutY + 1} / span ${creationDraft.layoutHeight}`,
                }}
                aria-hidden="true"
              >
                <span className="absolute left-1 top-1 rounded bg-white/90 px-2 py-1 text-[10px] font-semibold text-forest">
                  {creationDraft.layoutWidth} × {creationDraft.layoutHeight}
                </span>
              </div>
            )}
          </div>
          {guides.length > 0 && (
            <svg
              className="pointer-events-none absolute inset-0 z-30 h-full w-full text-terracotta"
              viewBox={`0 0 ${gridColumns} ${rowCount}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {guides.map((guide) => guide.axis === "x" ? (
                <line key={`x-${guide.position}`} x1={guide.position} x2={guide.position} y1={guide.start} y2={guide.end} stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
              ) : (
                <line key={`y-${guide.position}`} x1={guide.start} x2={guide.end} y1={guide.position} y2={guide.position} stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
          )}
        </div>
      </div>

      {collisionId && (
        <p role="alert" className="mt-3 rounded-[8px] bg-terracotta-light p-3 text-sm text-terracotta-dark">
          Die Bewegung wurde nicht gespeichert, weil sich die Elemente überlappen würden. Die Ausgangsposition bleibt erhalten.
        </p>
      )}
      {rotationBlockedId && (
        <p role="alert" className="mt-3 rounded-[8px] bg-terracotta-light p-3 text-sm text-terracotta-dark">
          Die Drehung wurde nicht gespeichert, weil das gedrehte Element nicht vollständig in das Raster passt.
        </p>
      )}
      {creationError && <p role="alert" className="mt-3 rounded-[8px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{creationError}</p>}

      {compactList && (
        <ul className="mt-5 divide-y divide-line border-y border-line" aria-label="Kompakte Elementliste">
          {orderedEntries.map((entry) => {
            const element = entry.bed;
            const bed = element.elementType === "bed" ? element.source : null;
            const path = element.elementType === "path" ? element.source : null;
            const object = element.elementType === "object" ? element.source : null;
            const id = element.source.id;
            const selected = isSelected(entry);
            return (
              <li key={entryKey(entry)}>
                <button
                  type="button"
                  onClick={() => selectEntry(entry)}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 px-2 py-2 text-left text-sm hover:bg-white",
                    selected && "bg-sage-light font-semibold",
                  )}
                  aria-pressed={selected}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-xs">
                    {bed
                      ? bedNumbers.get(id)
                      : path
                        ? <Route className="h-3.5 w-3.5" aria-hidden="true" />
                        : <span aria-hidden="true">{getGardenObjectIcon(object?.objectType)}</span>}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{element.source.name}</span>
                  <span className="shrink-0 text-xs text-muted">{bed
                    ? `${bed.plants.length} Pflanzen`
                    : path
                      ? path.surface
                      : getGardenObjectLabel(object?.objectType)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
