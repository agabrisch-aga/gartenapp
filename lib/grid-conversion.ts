import {
  DEFAULT_GRID_COLUMNS,
  DEFAULT_GRID_ROWS,
  MAX_GRID_COLUMNS,
  MAX_GRID_ROWS,
  getBedRotation,
  getLayoutFootprint,
  readBedLayout,
  type BedLayout,
  type BedLayoutValues,
} from "./bed-layout";
import { GRID_CELL_SIZE_CM, type GardenGridSource } from "./garden-grid";

export type LegacyGridConversion = {
  factor: number;
  baseColumns: number;
  baseRows: number;
};

function getDimension(value: number) {
  return Math.max(1, Math.round(value));
}

export function getLegacyGridConversion(source: GardenGridSource): LegacyGridConversion {
  const gardenWidthM = source.gardenWidthM ?? null;
  const gardenLengthM = source.gardenLengthM ?? null;
  const hasDimensions = gardenWidthM !== null && gardenLengthM !== null;
  const oldCellSizeCm = hasDimensions
    ? gardenWidthM * 100 / DEFAULT_GRID_COLUMNS
    : source.gridCellSizeCm;
  if (oldCellSizeCm === null || !Number.isFinite(oldCellSizeCm) || oldCellSizeCm <= 0) {
    throw new Error("Für die proportionale Umrechnung wird die bisherige Zellengröße oder ein vollständiges Gartenmaß benötigt.");
  }
  const factor = oldCellSizeCm / GRID_CELL_SIZE_CM;
  return {
    factor,
    baseColumns: hasDimensions
      ? getDimension(gardenWidthM * 100 / GRID_CELL_SIZE_CM)
      : getDimension(DEFAULT_GRID_COLUMNS * factor),
    baseRows: hasDimensions
      ? getDimension(gardenLengthM * 100 / GRID_CELL_SIZE_CM)
      : getDimension(DEFAULT_GRID_ROWS * factor),
  };
}

export function convertLegacyElement<T extends BedLayoutValues>(element: T, factor: number): T {
  const layout = readBedLayout(element);
  if (!layout) {
    return element;
  }
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new Error("Der Umrechnungsfaktor für das Gartenraster ist ungültig.");
  }
  const footprint = getLayoutFootprint(layout);
  const layoutX = Math.round(footprint.layoutX * factor);
  const layoutY = Math.round(footprint.layoutY * factor);
  const footprintWidth = Math.max(1, Math.round((footprint.layoutX + footprint.layoutWidth) * factor) - layoutX);
  const footprintHeight = Math.max(1, Math.round((footprint.layoutY + footprint.layoutHeight) * factor) - layoutY);
  const quarterTurn = getBedRotation(layout) % 180 !== 0;
  const converted = {
    layoutX,
    layoutY,
    layoutWidth: quarterTurn ? footprintHeight : footprintWidth,
    layoutHeight: quarterTurn ? footprintWidth : footprintHeight,
  };
  return {
    ...element,
    ...converted,
    ...(layout.rotation === undefined ? {} : { rotation: layout.rotation }),
  };
}

export function getConvertedGridDimensions(
  elements: readonly BedLayoutValues[],
  baseColumns: number,
  baseRows: number,
) {
  let maximumX = 0;
  let maximumY = 0;
  let pending = 0;
  for (const element of elements) {
    const layout = readBedLayout(element);
    if (!layout) {
      pending += 1;
      continue;
    }
    const footprint = getLayoutFootprint(layout);
    maximumX = Math.max(maximumX, footprint.layoutX + footprint.layoutWidth);
    maximumY = Math.max(maximumY, footprint.layoutY + footprint.layoutHeight);
  }
  const gridColumns = Math.max(baseColumns, maximumX);
  const gridRows = Math.max(baseRows, maximumY + pending * 2);
  if (gridColumns > MAX_GRID_COLUMNS || gridRows > MAX_GRID_ROWS) {
    throw new Error(`Das umgerechnete Raster überschreitet die Grenze von ${MAX_GRID_COLUMNS} Spalten oder ${MAX_GRID_ROWS} Zeilen.`);
  }
  return { gridColumns, gridRows };
}

export function convertLegacyGardenLayouts<B extends BedLayoutValues, P extends BedLayoutValues>(
  beds: readonly B[],
  paths: readonly P[],
  source: GardenGridSource,
) {
  const hasPositionedLayout = [...beds, ...paths].some((element) => readBedLayout(element) !== null);
  const hasDimensions = source.gardenWidthM != null && source.gardenLengthM != null;
  if (!hasPositionedLayout && !hasDimensions && source.gridCellSizeCm === null) {
    return {
      beds: [...beds],
      paths: [...paths],
      gridColumns: DEFAULT_GRID_COLUMNS,
      gridRows: DEFAULT_GRID_ROWS,
    };
  }
  const { factor, baseColumns, baseRows } = getLegacyGridConversion(source);
  const convertedBeds = beds.map((bed) => convertLegacyElement(bed, factor));
  const convertedPaths = paths.map((path) => convertLegacyElement(path, factor));
  const dimensions = getConvertedGridDimensions([...convertedBeds, ...convertedPaths], baseColumns, baseRows);
  return { beds: convertedBeds, paths: convertedPaths, ...dimensions };
}

export function convertLegacyLayout(layout: BedLayout, factor: number): BedLayout {
  return convertLegacyElement(layout, factor);
}
