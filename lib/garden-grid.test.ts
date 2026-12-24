import { describe, expect, it } from "vitest";
import { getGardenGrid } from "./garden-grid";

describe("garden grid", () => {
  it("verwendet feste 25-cm-Felder und das gespeicherte Raster ohne Gartenmaße", () => {
    expect(getGardenGrid({ gridCellSizeCm: null, gridColumns: 50, gridRows: 40 })).toMatchObject({
      gridCellSizeCm: 25,
      manualGridCellSizeCm: 25,
      gridColumns: 50,
      gridRows: 40,
      isDerived: false,
      effectiveGardenWidthM: null,
      effectiveGardenLengthM: null,
    });
  });

  it("leitet variable Spalten und Zeilen aus Metermaßen ab", () => {
    expect(getGardenGrid({ gridCellSizeCm: 25, gardenWidthM: 12.5, gardenLengthM: 10 })).toMatchObject({
      gridCellSizeCm: 25,
      manualGridCellSizeCm: 25,
      gardenWidthM: 12.5,
      gardenLengthM: 10,
      effectiveGardenWidthM: 12.5,
      effectiveGardenLengthM: 10,
      gridColumns: 50,
      gridRows: 40,
      isDerived: true,
    });
  });

  it("rundet auf ganze Felder und weist die effektiven Maße aus", () => {
    const grid = getGardenGrid({ gridCellSizeCm: null, gardenWidthM: 5.13, gardenLengthM: 7.13 });

    expect(grid.gridCellSizeCm).toBe(25);
    expect(grid.gridColumns).toBe(21);
    expect(grid.gridRows).toBe(29);
    expect(grid.effectiveGardenWidthM).toBe(5.25);
    expect(grid.effectiveGardenLengthM).toBe(7.25);
  });

  it("berücksichtigt gespeicherte Rastermaße und mindestens ein Feld", () => {
    expect(getGardenGrid({
      gridCellSizeCm: 25,
      gardenWidthM: 12.5,
      gardenLengthM: 10,
      gridColumns: 50,
      gridRows: 44,
    })).toMatchObject({ gridColumns: 50, gridRows: 44, effectiveGardenLengthM: 11 });
    expect(getGardenGrid({ gridCellSizeCm: 25, gardenWidthM: 0.01, gardenLengthM: 0.01 })).toMatchObject({
      gridColumns: 1,
      gridRows: 1,
      effectiveGardenWidthM: 0.25,
      effectiveGardenLengthM: 0.25,
    });
  });
});
