import { BED_GRID_COLUMNS, BED_GRID_MAX_ROWS } from "./bed-layout";

export type GardenGridSource = {
  gridCellSizeCm: number | null;
  gardenWidthM?: number | null;
  gardenLengthM?: number | null;
};

export type GardenGrid = {
  gridCellSizeCm: number | null;
  manualGridCellSizeCm: number | null;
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

export function getGardenGrid(source: GardenGridSource): GardenGrid {
  const manualGridCellSizeCm = source.gridCellSizeCm;
  const gardenWidthM = source.gardenWidthM ?? null;
  const gardenLengthM = source.gardenLengthM ?? null;
  if (gardenWidthM !== null && gardenLengthM !== null) {
    const gridCellSizeCm = gardenWidthM * 100 / BED_GRID_COLUMNS;
    const gridRows = Math.round(gardenLengthM * 100 / gridCellSizeCm);
    return {
      gridCellSizeCm,
      manualGridCellSizeCm,
      gardenWidthM,
      gardenLengthM,
      effectiveGardenWidthM: BED_GRID_COLUMNS * gridCellSizeCm / 100,
      effectiveGardenLengthM: gridRows * gridCellSizeCm / 100,
      gridColumns: BED_GRID_COLUMNS,
      gridRows,
      isDerived: true,
    };
  }

  return {
    gridCellSizeCm: manualGridCellSizeCm,
    manualGridCellSizeCm,
    gardenWidthM: null,
    gardenLengthM: null,
    effectiveGardenWidthM: null,
    effectiveGardenLengthM: null,
    gridColumns: BED_GRID_COLUMNS,
    gridRows: BED_GRID_MAX_ROWS,
    isDerived: false,
  };
}
