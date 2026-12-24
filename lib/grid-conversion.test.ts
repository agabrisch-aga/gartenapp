import { describe, expect, it } from "vitest";
import { getLayoutFootprint, rectanglesOverlap, readBedLayout } from "./bed-layout";
import {
  convertLegacyGardenLayouts,
  getConvertedGridDimensions,
  getLegacyGridConversion,
} from "./grid-conversion";

describe("legacy grid conversion", () => {
  it("leitet die bisherige Feldgröße und den Faktor 2 aus Gartenmaßen ab", () => {
    expect(getLegacyGridConversion({
      gridCellSizeCm: 25,
      gardenWidthM: 6,
      gardenLengthM: 12,
    })).toEqual({ factor: 2, baseColumns: 24, baseRows: 48 });
  });

  it("convertiert angrenzende Elemente proportional ohne Überlappung", () => {
    const result = convertLegacyGardenLayouts(
      [{ name: "Beet", layoutX: 1, layoutY: 2, layoutWidth: 2, layoutHeight: 3 }],
      [{ name: "Weg", layoutX: 3, layoutY: 2, layoutWidth: 1, layoutHeight: 3 }],
      { gridCellSizeCm: 50 },
    );

    expect(result.beds[0]).toMatchObject({ layoutX: 2, layoutY: 4, layoutWidth: 4, layoutHeight: 6 });
    expect(result.paths[0]).toMatchObject({ layoutX: 6, layoutY: 4, layoutWidth: 2, layoutHeight: 6 });
    expect(rectanglesOverlap(readBedLayout(result.beds[0])!, readBedLayout(result.paths[0])!)).toBe(false);
    expect(result).toMatchObject({ gridColumns: 24, gridRows: 200 });
  });

  it("erhält die physische Fläche gedrehter Elemente", () => {
    const result = convertLegacyGardenLayouts(
      [{ name: "Gedreht", layoutX: 1, layoutY: 1, layoutWidth: 4, layoutHeight: 2, rotation: 90 }],
      [],
      { gridCellSizeCm: 25, gardenWidthM: 6, gardenLengthM: 12 },
    );

    expect(result.beds[0]).toMatchObject({
      layoutX: 2,
      layoutY: 2,
      layoutWidth: 8,
      layoutHeight: 4,
      rotation: 90,
    });
    expect(getLayoutFootprint(readBedLayout(result.beds[0])!)).toEqual({
      layoutX: 2,
      layoutY: 2,
      layoutWidth: 4,
      layoutHeight: 8,
    });
  });

  it("lässt Platz für nicht positionierte Elemente und begrenzt das Raster", () => {
    const result = convertLegacyGardenLayouts(
      [
        { name: "Unten", layoutX: 0, layoutY: 99, layoutWidth: 2, layoutHeight: 1 },
        { name: "Neu" },
      ],
      [],
      { gridCellSizeCm: 25 },
    );
    expect(result).toMatchObject({ gridColumns: 12, gridRows: 102 });
    expect(result.beds[1]).toEqual({ name: "Neu" });

    expect(() => getConvertedGridDimensions([
      { layoutX: 0, layoutY: 799, layoutWidth: 1, layoutHeight: 1 },
      {},
    ], 12, 800)).toThrow("100 Spalten oder 800 Zeilen");
    expect(() => getConvertedGridDimensions([
      { layoutX: 99, layoutY: 0, layoutWidth: 2, layoutHeight: 1 },
    ], 100, 100)).toThrow("100 Spalten oder 800 Zeilen");
  });

  it("verwirft unbekannte alte Maßstäbe nur bei positionierten Layouts", () => {
    expect(() => convertLegacyGardenLayouts(
      [{ name: "Bestand", layoutX: 0, layoutY: 0, layoutWidth: 2, layoutHeight: 2 }],
      [],
      { gridCellSizeCm: null },
    )).toThrow("bisherige Zellengröße");

    const pending = { name: "Neu", layoutX: null };
    expect(convertLegacyGardenLayouts([pending], [], { gridCellSizeCm: null })).toEqual({
      beds: [pending],
      paths: [],
      gridColumns: 12,
      gridRows: 100,
    });
  });
});
