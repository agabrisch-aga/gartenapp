export const BED_GRID_COLUMNS = 12;
export const BED_GRID_MAX_ROWS = 100;
export const BED_DEFAULT_WIDTH = 4;
export const BED_DEFAULT_HEIGHT = 2;
export const BED_MIN_WIDTH = 1;
export const BED_MIN_HEIGHT = 1;
export const BED_MAX_HEIGHT = BED_GRID_MAX_ROWS;
export const PATH_MIN_WIDTH = 1;
export const PATH_MAX_HEIGHT = 12;

export type BedLayout = {
  layoutX: number;
  layoutY: number;
  layoutWidth: number;
  layoutHeight: number;
  rotation?: number;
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
  rotation?: number | null;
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

export function getBedRotation(layout: BedLayout) {
  const rotation = ((layout.rotation ?? 0) % 360 + 360) % 360;
  return rotation === 90 || rotation === 180 || rotation === 270 ? rotation : 0;
}

export function getLayoutSize(layout: BedLayout) {
  const quarterTurn = getBedRotation(layout) % 180 !== 0;
  return quarterTurn
    ? { width: layout.layoutHeight, height: layout.layoutWidth }
    : { width: layout.layoutWidth, height: layout.layoutHeight };
}

export function getLayoutFootprint(layout: BedLayout) {
  const size = getLayoutSize(layout);
  return {
    layoutX: layout.layoutX,
    layoutY: layout.layoutY,
    layoutWidth: size.width,
    layoutHeight: size.height,
  };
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
  if (!isBedLayout(value)) {
    return null;
  }
  const layout = {
    layoutX: value.layoutX,
    layoutY: value.layoutY,
    layoutWidth: value.layoutWidth,
    layoutHeight: value.layoutHeight,
  };
  return value.rotation === undefined || value.rotation === null
    ? layout
    : { ...layout, rotation: getBedRotation(value) };
}

export function rectanglesOverlap(a: BedLayout, b: BedLayout) {
  const footprintA = getLayoutFootprint(a);
  const footprintB = getLayoutFootprint(b);
  return footprintA.layoutX < footprintB.layoutX + footprintB.layoutWidth
    && footprintA.layoutX + footprintA.layoutWidth > footprintB.layoutX
    && footprintA.layoutY < footprintB.layoutY + footprintB.layoutHeight
    && footprintA.layoutY + footprintA.layoutHeight > footprintB.layoutY;
}

export function layoutsEqual(a: BedLayout, b: BedLayout) {
  return a.layoutX === b.layoutX
    && a.layoutY === b.layoutY
    && a.layoutWidth === b.layoutWidth
    && a.layoutHeight === b.layoutHeight
    && getBedRotation(a) === getBedRotation(b);
}

export function moveBedLayout(
  layout: BedLayout,
  deltaX: number,
  deltaY: number,
  maximumRows = BED_GRID_MAX_ROWS,
): BedLayout {
  const size = getLayoutSize(layout);
  return {
    ...layout,
    layoutX: clamp(layout.layoutX + deltaX, 0, BED_GRID_COLUMNS - size.width),
    layoutY: clamp(layout.layoutY + deltaY, 0, maximumRows - size.height),
  };
}

export function resizeBedLayout(
  layout: BedLayout,
  deltaX: number,
  deltaY: number,
  minimumWidth = BED_MIN_WIDTH,
  maximumHeight = BED_MAX_HEIGHT,
  maximumRows = BED_GRID_MAX_ROWS,
): BedLayout {
  if (getBedRotation(layout) % 180 !== 0) {
    return {
      ...layout,
      layoutWidth: clamp(
        layout.layoutWidth + deltaY,
        minimumWidth,
        Math.min(maximumHeight, maximumRows - layout.layoutY),
      ),
      layoutHeight: clamp(
        layout.layoutHeight + deltaX,
        BED_MIN_HEIGHT,
        BED_GRID_COLUMNS - layout.layoutX,
      ),
    };
  }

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
      Math.min(maximumHeight, maximumRows - layout.layoutY),
    ),
  };
}

export function rotateBedLayout(
  layout: BedLayout,
  steps: number,
  maximumRows = BED_GRID_MAX_ROWS,
): BedLayout {
  const quarterTurns = Math.trunc(steps);
  const rotation = ((getBedRotation(layout) + quarterTurns * 90) % 360 + 360) % 360;
  if (quarterTurns % 2 === 0) {
    return { ...layout, rotation };
  }

  const currentSize = getLayoutSize(layout);
  const nextWidth = currentSize.height;
  const nextHeight = currentSize.width;
  if (nextWidth > BED_GRID_COLUMNS || nextHeight > maximumRows) {
    return layout;
  }
  const centerX = layout.layoutX + currentSize.width / 2;
  const centerY = layout.layoutY + currentSize.height / 2;
  return {
    ...layout,
    layoutX: clamp(Math.round(centerX - nextWidth / 2), 0, BED_GRID_COLUMNS - nextWidth),
    layoutY: clamp(Math.round(centerY - nextHeight / 2), 0, maximumRows - nextHeight),
    rotation,
  };
}

export function findAvailableBedLayout(
  occupiedLayouts: BedLayout[],
  width = BED_DEFAULT_WIDTH,
  height = BED_DEFAULT_HEIGHT,
  maximumRows = BED_GRID_MAX_ROWS,
): BedLayout {
  const occupied = new Set(
    occupiedLayouts.flatMap((layout) => {
      const footprint = getLayoutFootprint(layout);
      const cells: string[] = [];
      for (let y = footprint.layoutY; y < footprint.layoutY + footprint.layoutHeight; y += 1) {
        for (let x = footprint.layoutX; x < footprint.layoutX + footprint.layoutWidth; x += 1) {
          cells.push(`${x}:${y}`);
        }
      }
      return cells;
    }),
  );

  for (let y = 0; y <= maximumRows - height; y += 1) {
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

export function getLayoutEntries<T extends BedLayoutSource>(
  items: readonly T[],
  maximumRows = BED_GRID_MAX_ROWS,
): BedLayoutEntry<T>[] {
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
      maximumRows,
    );
    entries.push({ bed, layout });
    occupied.push(layout);
  }

  return entries.sort((a, b) => {
    const footprintA = getLayoutFootprint(a.layout);
    const footprintB = getLayoutFootprint(b.layout);
    return footprintA.layoutY - footprintB.layoutY
      || footprintA.layoutX - footprintB.layoutX
      || compareBedNames(a.bed, b.bed);
  });
}

export function getBedLayoutEntries<T extends BedLayoutSource>(
  beds: readonly T[],
  maximumRows = BED_GRID_MAX_ROWS,
): BedLayoutEntry<T>[] {
  return getLayoutEntries(beds, maximumRows);
}

export function getSuggestedBedLayout(
  beds: readonly BedLayoutSource[],
  maximumRows = BED_GRID_MAX_ROWS,
) {
  return findAvailableBedLayout(
    getBedLayoutEntries(beds, maximumRows).map((entry) => entry.layout),
    BED_DEFAULT_WIDTH,
    BED_DEFAULT_HEIGHT,
    maximumRows,
  );
}
