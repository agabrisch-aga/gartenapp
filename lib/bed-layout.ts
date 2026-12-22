export const BED_GRID_COLUMNS = 12;
export const BED_GRID_MAX_ROWS = 100;
export const BED_DEFAULT_WIDTH = 4;
export const BED_DEFAULT_HEIGHT = 2;
export const BED_MIN_WIDTH = 3;
export const BED_MIN_HEIGHT = 1;
export const BED_MAX_HEIGHT = 12;

export type BedLayout = {
  layoutX: number;
  layoutY: number;
  layoutWidth: number;
  layoutHeight: number;
};

export type BedLayoutValues = Partial<Record<keyof BedLayout, number | null>>;

export type BedLayoutSource = {
  id: string;
  name: string;
  createdAt: string;
  layoutX?: number | null;
  layoutY?: number | null;
  layoutWidth?: number | null;
  layoutHeight?: number | null;
  defaultLayoutWidth?: number;
  defaultLayoutHeight?: number;
};

export type BedLayoutEntry<T extends BedLayoutSource> = {
  bed: T;
  layout: BedLayout;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function compareBedNames(a: BedLayoutSource, b: BedLayoutSource) {
  return a.name.localeCompare(b.name, "de")
    || a.createdAt.localeCompare(b.createdAt)
    || a.id.localeCompare(b.id);
}

export function isBedLayout(value: BedLayoutValues | null | undefined): value is BedLayout {
  return typeof value?.layoutX === "number"
    && typeof value.layoutY === "number"
    && typeof value.layoutWidth === "number"
    && typeof value.layoutHeight === "number";
}

export function readBedLayout(value: BedLayoutValues | null | undefined): BedLayout | null {
  return isBedLayout(value) ? {
    layoutX: value.layoutX,
    layoutY: value.layoutY,
    layoutWidth: value.layoutWidth,
    layoutHeight: value.layoutHeight,
  } : null;
}

export function rectanglesOverlap(a: BedLayout, b: BedLayout) {
  return a.layoutX < b.layoutX + b.layoutWidth
    && a.layoutX + a.layoutWidth > b.layoutX
    && a.layoutY < b.layoutY + b.layoutHeight
    && a.layoutY + a.layoutHeight > b.layoutY;
}

export function layoutsEqual(a: BedLayout, b: BedLayout) {
  return a.layoutX === b.layoutX
    && a.layoutY === b.layoutY
    && a.layoutWidth === b.layoutWidth
    && a.layoutHeight === b.layoutHeight;
}

export function moveBedLayout(layout: BedLayout, deltaX: number, deltaY: number): BedLayout {
  return {
    ...layout,
    layoutX: clamp(layout.layoutX + deltaX, 0, BED_GRID_COLUMNS - layout.layoutWidth),
    layoutY: clamp(layout.layoutY + deltaY, 0, BED_GRID_MAX_ROWS - layout.layoutHeight),
  };
}

export function resizeBedLayout(
  layout: BedLayout,
  deltaX: number,
  deltaY: number,
  minimumWidth = BED_MIN_WIDTH,
): BedLayout {
  return {
    ...layout,
    layoutWidth: clamp(
      layout.layoutWidth + deltaX,
      minimumWidth,
      BED_GRID_COLUMNS - layout.layoutX,
    ),
    layoutHeight: clamp(
      layout.layoutHeight + deltaY,
      BED_MIN_HEIGHT,
      Math.min(BED_MAX_HEIGHT, BED_GRID_MAX_ROWS - layout.layoutY),
    ),
  };
}

export function findAvailableBedLayout(
  occupiedLayouts: BedLayout[],
  width = BED_DEFAULT_WIDTH,
  height = BED_DEFAULT_HEIGHT,
): BedLayout {
  const occupied = new Set(
    occupiedLayouts.flatMap((layout) => {
      const cells: string[] = [];
      for (let y = layout.layoutY; y < layout.layoutY + layout.layoutHeight; y += 1) {
        for (let x = layout.layoutX; x < layout.layoutX + layout.layoutWidth; x += 1) {
          cells.push(`${x}:${y}`);
        }
      }
      return cells;
    }),
  );

  for (let y = 0; y <= BED_GRID_MAX_ROWS - height; y += 1) {
    for (let x = 0; x <= BED_GRID_COLUMNS - width; x += 1) {
      let available = true;
      for (let cellY = y; cellY < y + height && available; cellY += 1) {
        for (let cellX = x; cellX < x + width; cellX += 1) {
          if (occupied.has(`${cellX}:${cellY}`)) {
            available = false;
            break;
          }
        }
      }
      if (available) {
        return { layoutX: x, layoutY: y, layoutWidth: width, layoutHeight: height };
      }
    }
  }

  throw new Error("Kein freier Platz im Gartenraster gefunden.");
}

export function getLayoutEntries<T extends BedLayoutSource>(items: readonly T[]): BedLayoutEntry<T>[] {
  const entries: BedLayoutEntry<T>[] = [];
  const pending: T[] = [];

  for (const item of items) {
    const layout = readBedLayout(item);
    if (layout) {
      entries.push({ bed: item, layout });
    } else {
      pending.push(item);
    }
  }

  const occupied = entries.map((entry) => entry.layout);
  pending.sort(compareBedNames);
  for (const bed of pending) {
    const layout = findAvailableBedLayout(
      occupied,
      bed.defaultLayoutWidth ?? BED_DEFAULT_WIDTH,
      bed.defaultLayoutHeight ?? BED_DEFAULT_HEIGHT,
    );
    entries.push({ bed, layout });
    occupied.push(layout);
  }

  return entries.sort((a, b) => a.layout.layoutY - b.layout.layoutY
    || a.layout.layoutX - b.layout.layoutX
    || compareBedNames(a.bed, b.bed));
}

export function getBedLayoutEntries<T extends BedLayoutSource>(beds: readonly T[]): BedLayoutEntry<T>[] {
  return getLayoutEntries(beds);
}

export function getSuggestedBedLayout(beds: readonly BedLayoutSource[]) {
  return findAvailableBedLayout(getBedLayoutEntries(beds).map((entry) => entry.layout));
}
