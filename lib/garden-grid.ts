import {
  DEFAULT_GRID_COLUMNS,
  DEFAULT_GRID_ROWS,
} from "./bed-layout";

export const GRID_CELL_SIZE_CM = 25;

export type GardenGridSource = {
  gridCellSizeCm: number | null;
  gardenWidthM?: number | null;
  gardenLengthM?: number | null;
  gridColumns?: number | null;
  gridRows?: number | null;
};

export type GardenGrid = {
  gridCellSizeCm: number;
  manualGridCellSizeCm: number;
  gardenWidthM: number | null;
  gardenLengthM: number | null;
  effectiveGardenWidthM: number | null;
  effectiveGardenLengthM: number | null;
  gridColumns: number;
  gridRows: number;
  isDerived: boolean;
};

export function formatCentimeters(value: number) {
  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value)} cm`;
}

export function formatMeters(value: number) {
  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value)} m`;
}

function getDimension(value: number) {
  return Math.max(1, Math.round(value));
}

export function getGardenGrid(source: GardenGridSource): GardenGrid {
  const gardenWidthM = source.gardenWidthM ?? null;
  const gardenLengthM = source.gardenLengthM ?? null;
  const isDerived = gardenWidthM !== null && gardenLengthM !== null;
  const derivedColumns = isDerived
    ? getDimension(gardenWidthM * 100 / GRID_CELL_SIZE_CM)
    : null;
  const derivedRows = isDerived
    ? getDimension(gardenLengthM * 100 / GRID_CELL_SIZE_CM)
    : null;
  const gridColumns = source.gridColumns ?? derivedColumns ?? DEFAULT_GRID_COLUMNS;
  const gridRows = source.gridRows ?? derivedRows ?? DEFAULT_GRID_ROWS;

  return {
    gridCellSizeCm: GRID_CELL_SIZE_CM,
    manualGridCellSizeCm: GRID_CELL_SIZE_CM,
    gardenWidthM: isDerived ? gardenWidthM : null,
    gardenLengthM: isDerived ? gardenLengthM : null,
    effectiveGardenWidthM: isDerived ? gridColumns * GRID_CELL_SIZE_CM / 100 : null,
    effectiveGardenLengthM: isDerived ? gridRows * GRID_CELL_SIZE_CM / 100 : null,
    gridColumns,
    gridRows,
    isDerived,
  };
}
