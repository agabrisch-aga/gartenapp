import { describe, expect, it } from "vitest";
import { getGardenGrid } from "./garden-grid";

describe("garden grid", () => {
  it("behält den manuellen Maßstab ohne Gartenmaße", () => {
    expect(getGardenGrid({ gridCellSizeCm: 25 })).toMatchObject({
      gridCellSizeCm: 25,
      manualGridCellSizeCm: 25,
      gridColumns: 12,
      gridRows: 100,
      isDerived: false,
      effectiveGardenLengthM: null,
    });
  });

  it("leitet quadratische Felder und Zeilen aus Metermaßen ab", () => {
    expect(getGardenGrid({ gridCellSizeCm: 25, gardenWidthM: 6, gardenLengthM: 12 })).toMatchObject({
      gridCellSizeCm: 50,
      manualGridCellSizeCm: 25,
      gardenWidthM: 6,
      gardenLengthM: 12,
      effectiveGardenWidthM: 6,
      effectiveGardenLengthM: 12,
      gridColumns: 12,
      gridRows: 24,
      isDerived: true,
    });
  });

  it("rundet die Zeilenzahl und weist die effektive Länge aus", () => {
    const grid = getGardenGrid({ gridCellSizeCm: null, gardenWidthM: 5, gardenLengthM: 7 });

    expect(grid.gridCellSizeCm).toBeCloseTo(41.6667, 3);
    expect(grid.gridRows).toBe(17);
    expect(grid.effectiveGardenWidthM).toBe(5);
    expect(grid.effectiveGardenLengthM).toBeCloseTo(7.0833, 3);
  });
});
