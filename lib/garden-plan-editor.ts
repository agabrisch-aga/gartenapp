import {
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  getLayoutEntries,
  getLayoutFootprint,
  layoutsEqual,
  moveBedLayout,
  rectanglesOverlap,
  type BedLayout,
  type BedLayoutSource,
} from "./bed-layout";

export type GardenElementType = "bed" | "path";

export type GardenLayoutAssignment = {
  elementType: GardenElementType;
  id: string;
  layout: BedLayout;
};

export type EditorLayoutEntry = {
  key: string;
  elementType: GardenElementType;
  id: string;
  name: string;
  createdAt: string;
  layout: BedLayout;
};

export type AlignmentGuide = {
  axis: "x" | "y";
  position: number;
  start: number;
  end: number;
};

type AxisAlignment = {
  delta: number;
  position: number;
  other: BedLayout;
};

function compareEntries(a: EditorLayoutEntry, b: EditorLayoutEntry) {
  const footprintA = getLayoutFootprint(a.layout);
  const footprintB = getLayoutFootprint(b.layout);
  return footprintA.layoutY - footprintB.layoutY
    || footprintA.layoutX - footprintB.layoutX
    || a.name.localeCompare(b.name, "de")
    || a.createdAt.localeCompare(b.createdAt)
    || a.id.localeCompare(b.id);
}

function findFootprintPosition(
  occupied: readonly BedLayout[],
  width: number,
  height: number,
  maximumRows: number,
  maximumColumns: number,
) {
  if (width > maximumColumns || height > maximumRows) {
    throw new Error("Das Element passt nicht in das Gartenraster.");
  }
  for (let y = 0; y <= maximumRows - height; y += 1) {
    for (let x = 0; x <= maximumColumns - width; x += 1) {
      const candidate = { layoutX: x, layoutY: y, layoutWidth: width, layoutHeight: height };
      if (!occupied.some((layout) => rectanglesOverlap(layout, candidate))) {
        return { x, y };
      }
    }
  }
  throw new Error("Kein freier Platz im Gartenraster gefunden.");
}

export function createArrangementSuggestion(
  entries: readonly EditorLayoutEntry[],
  maximumRows = BED_GRID_MAX_ROWS,
  maximumColumns = BED_GRID_COLUMNS,
): GardenLayoutAssignment[] {
  const occupied: BedLayout[] = [];
  return [...entries].sort(compareEntries).map((entry) => {
    const footprint = getLayoutFootprint(entry.layout);
    const position = findFootprintPosition(occupied, footprint.layoutWidth, footprint.layoutHeight, maximumRows, maximumColumns);
    const layout = { ...entry.layout, layoutX: position.x, layoutY: position.y };
    occupied.push(layout);
    return { elementType: entry.elementType, id: entry.id, layout };
  });
}

export function findNearestAvailableLayout(
  occupied: readonly BedLayout[],
  source: BedLayout,
  maximumRows = BED_GRID_MAX_ROWS,
  maximumColumns = BED_GRID_COLUMNS,
): BedLayout {
  const footprint = getLayoutFootprint(source);
  let best: { layout: BedLayout; distance: number; y: number; x: number } | null = null;
  for (let y = 0; y <= maximumRows - footprint.layoutHeight; y += 1) {
    for (let x = 0; x <= maximumColumns - footprint.layoutWidth; x += 1) {
      const layout = { ...source, layoutX: x, layoutY: y };
      if (occupied.some((other) => rectanglesOverlap(other, layout))) {
        continue;
      }
      const distance = (x - footprint.layoutX) ** 2 + (y - footprint.layoutY) ** 2;
      if (!best || distance < best.distance || (distance === best.distance && (y < best.y || (y === best.y && x < best.x)))) {
        best = { layout, distance, y, x };
      }
    }
  }
  if (!best) {
    throw new Error("Kein freier Platz für das Duplikat gefunden.");
  }
  return best.layout;
}

export function getDuplicateName(sourceName: string, existingNames: readonly string[]) {
  const names = new Set(existingNames.map((name) => name.trim().toLocaleLowerCase("de")));
  const source = sourceName.trim();
  const baseSuffix = " Kopie";
  const base = `${source.slice(0, 100 - baseSuffix.length)}${baseSuffix}`;
  if (!names.has(base.toLocaleLowerCase("de"))) {
    return base;
  }
  for (let index = 2; ; index += 1) {
    const suffix = ` Kopie ${index}`;
    const candidate = `${source.slice(0, 100 - suffix.length)}${suffix}`;
    if (!names.has(candidate.toLocaleLowerCase("de"))) {
      return candidate;
    }
  }
}

function getAxisAlignments(
  candidate: BedLayout,
  others: readonly BedLayout[],
  axis: "x" | "y",
  threshold: number,
): AxisAlignment[] {
  const footprint = getLayoutFootprint(candidate);
  const candidateStart = axis === "x" ? footprint.layoutX : footprint.layoutY;
  const candidateSize = axis === "x" ? footprint.layoutWidth : footprint.layoutHeight;
  const candidateEdges = [candidateStart, candidateStart + candidateSize / 2, candidateStart + candidateSize];
  const alignments: AxisAlignment[] = [];
  for (const other of others) {
    const otherFootprint = getLayoutFootprint(other);
    const otherStart = axis === "x" ? otherFootprint.layoutX : otherFootprint.layoutY;
    const otherSize = axis === "x" ? otherFootprint.layoutWidth : otherFootprint.layoutHeight;
    const otherEdges = [otherStart, otherStart + otherSize / 2, otherStart + otherSize];
    for (const candidateEdge of candidateEdges) {
      for (const position of otherEdges) {
        const delta = position - candidateEdge;
        const nextStart = candidateStart + delta;
        if (Math.abs(delta) <= threshold && Number.isInteger(nextStart)) {
          alignments.push({ delta, position, other });
        }
      }
    }
  }
  return alignments;
}

function getBestAlignment(alignments: readonly AxisAlignment[]) {
  return alignments.reduce<AxisAlignment | null>((best, alignment) => {
    if (!best || Math.abs(alignment.delta) < Math.abs(best.delta)) {
      return alignment;
    }
    return best;
  }, null);
}

function createGuide(
  axis: "x" | "y",
  alignment: AxisAlignment,
  candidate: BedLayout,
): AlignmentGuide | null {
  const footprint = getLayoutFootprint(candidate);
  const other = getLayoutFootprint(alignment.other);
  const candidateStart = axis === "x" ? footprint.layoutX : footprint.layoutY;
  const candidateSize = axis === "x" ? footprint.layoutWidth : footprint.layoutHeight;
  const edges = [candidateStart, candidateStart + candidateSize / 2, candidateStart + candidateSize];
  if (!edges.includes(alignment.position)) {
    return null;
  }
  const otherStart = axis === "x" ? other.layoutX : other.layoutY;
  const otherSize = axis === "x" ? other.layoutWidth : other.layoutHeight;
  return {
    axis,
    position: alignment.position,
    start: Math.min(candidateStart, otherStart),
    end: Math.max(candidateStart + candidateSize, otherStart + otherSize),
  };
}

export function snapLayoutToNeighbors(
  candidate: BedLayout,
  others: readonly BedLayout[],
  maximumRows = BED_GRID_MAX_ROWS,
  threshold = 1,
  maximumColumns = BED_GRID_COLUMNS,
): { layout: BedLayout; guides: AlignmentGuide[] } {
  const bestX = getBestAlignment(getAxisAlignments(candidate, others, "x", threshold));
  const bestY = getBestAlignment(getAxisAlignments(candidate, others, "y", threshold));
  const layout = moveBedLayout(candidate, bestX?.delta ?? 0, bestY?.delta ?? 0, maximumRows, maximumColumns);
  const guides = [
    bestX ? createGuide("x", bestX, layout) : null,
    bestY ? createGuide("y", bestY, layout) : null,
  ].filter((guide): guide is AlignmentGuide => guide !== null);
  return { layout, guides };
}

export type GardenLayoutItem = BedLayoutSource & {
  elementType: GardenElementType;
};

export function resolveGardenLayoutAssignments<T extends GardenLayoutItem>(
  items: readonly T[],
  assignments: readonly GardenLayoutAssignment[],
  maximumRows = BED_GRID_MAX_ROWS,
  maximumColumns = BED_GRID_COLUMNS,
): T[] {
  const resolved = items.map((item) => ({ ...item }));
  for (const assignment of assignments) {
    const item = resolved.find((candidate) => candidate.id === assignment.id && candidate.elementType === assignment.elementType);
    if (!item) {
      throw new Error("Ein zu aktualisierendes Element wurde nicht gefunden.");
    }
    const footprint = getLayoutFootprint(assignment.layout);
    if (footprint.layoutX + footprint.layoutWidth > maximumColumns || footprint.layoutY + footprint.layoutHeight > maximumRows) {
      throw new Error("Ein Element ragt über das aktuelle Gartenraster hinaus.");
    }
    Object.assign(item, assignment.layout);
  }
  const entries = getLayoutEntries(resolved, maximumRows, maximumColumns);
  for (let index = 0; index < entries.length; index += 1) {
    for (const other of entries.slice(index + 1)) {
      if (rectanglesOverlap(entries[index].layout, other.layout)) {
        throw new Error("Beete und Wege dürfen sich nicht überlappen.");
      }
    }
  }
  return resolved;
}

export function haveLayoutAssignmentsChanged(
  before: readonly GardenLayoutAssignment[],
  after: readonly GardenLayoutAssignment[],
) {
  if (before.length !== after.length) {
    return true;
  }
  const beforeMap = new Map(before.map((item) => [`${item.elementType}:${item.id}`, item.layout]));
  return after.some((item) => {
    const previous = beforeMap.get(`${item.elementType}:${item.id}`);
    return !previous || !layoutsEqual(previous, item.layout);
  });
}
