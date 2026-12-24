import { describe, expect, it } from "vitest";
import {
  PATH_MAX_HEIGHT,
  PATH_MIN_WIDTH,
  findAvailableBedLayout,
  getBedLayoutEntries,
  getLayoutFootprint,
  getSuggestedBedLayout,
  moveBedLayout,
  rectanglesOverlap,
  resizeBedLayout,
  rotateBedLayout,
  type BedLayout,
  type BedLayoutSource,
} from "./bed-layout";

function layout(x: number, y: number, width = 4, height = 2): BedLayout {
  return { layoutX: x, layoutY: y, layoutWidth: width, layoutHeight: height };
}

function bed(id: string, name: string, bedLayout?: BedLayout): BedLayoutSource {
  return {
    id,
    name,
    createdAt: `2026-01-01T00:00:0${id}Z`,
    ...bedLayout,
  };
}

describe("bed layout", () => {
  it("ordnet bestehende Beete automatisch ohne Überschneidungen an", () => {
    const entries = getBedLayoutEntries([
      bed("3", "Gamma"),
      bed("1", "Alpha"),
      bed("2", "Beta"),
    ]);

    expect(entries.map((entry) => entry.bed.id)).toEqual(["1", "2", "3"]);
    expect(entries.map((entry) => entry.layout.layoutX)).toEqual([0, 4, 8]);
    for (let index = 0; index < entries.length; index += 1) {
      for (let other = index + 1; other < entries.length; other += 1) {
        expect(rectanglesOverlap(entries[index].layout, entries[other].layout)).toBe(false);
      }
    }
  });

  it("berücksichtigt gespeicherte Positionen und sortiert nach dem Raster", () => {
    const entries = getBedLayoutEntries([
      bed("2", "Alpha", layout(4, 0)),
      bed("1", "Zulu", layout(0, 0)),
      bed("3", "Automatisch"),
    ]);

    expect(entries.slice(0, 2).map((entry) => entry.bed.id)).toEqual(["1", "2"]);
    expect(entries[2].layout.layoutX).toBe(8);
    expect(rectanglesOverlap(entries[0].layout, entries[2].layout)).toBe(false);
    expect(rectanglesOverlap(entries[1].layout, entries[2].layout)).toBe(false);
  });

  it("findet den nächsten freien Platz", () => {
    const occupied = [layout(0, 0), layout(4, 0), layout(8, 0)];
    expect(findAvailableBedLayout(occupied)).toEqual(layout(0, 2));
    expect(getSuggestedBedLayout([
      bed("1", "Eins", layout(0, 0)),
      bed("2", "Zwei", layout(4, 0)),
      bed("3", "Drei", layout(8, 0)),
    ])).toEqual(layout(0, 2));
  });

  it("begrenzt Verschieben und Größenändern auf das Raster", () => {
    expect(moveBedLayout(layout(0, 0), -3, -2)).toEqual(layout(0, 0));
    expect(moveBedLayout(layout(0, 0), 500, 500)).toEqual(layout(8, 98));
    expect(resizeBedLayout(layout(0, 0), -10, -10)).toEqual(layout(0, 0, 1, 1));
    expect(resizeBedLayout(layout(9, 0, 3, 2), 10, 200)).toEqual(layout(9, 0, 3, 100));
  });

  it("erkennt nur echte Überschneidungen, nicht angrenzende Beete", () => {
    expect(rectanglesOverlap(layout(0, 0), layout(4, 0))).toBe(false);
    expect(rectanglesOverlap(layout(0, 0), layout(3, 1))).toBe(true);
  });

  it("dreht in 90°-Schritten und erhält die Grundmaße", () => {
    const original = layout(2, 3);
    const rotated = rotateBedLayout(original, 1);

    expect(rotated).toEqual({ ...original, layoutX: 3, layoutY: 2, rotation: 90 });
    expect(getLayoutFootprint(rotated)).toEqual(layout(3, 2, 2, 4));
    expect(getLayoutFootprint(rotateBedLayout(rotated, 1))).toEqual(getLayoutFootprint(original));
    expect(rotateBedLayout(rotated, 1).rotation).toBe(180);
    expect(rotateBedLayout(rotated, 2).rotation).toBe(270);
    expect(rotateBedLayout(rotated, 3)).toEqual({ ...original, rotation: 0 });
  });

  it("verschiebt und skaliert gedrehte Beete anhand ihrer belegten Fläche", () => {
    const rotated = { ...layout(1, 0), rotation: 90 };

    expect(getLayoutFootprint(moveBedLayout(rotated, 500, 500))).toEqual(layout(10, 96, 2, 4));
    expect(getLayoutFootprint(resizeBedLayout(rotated, 1, 1))).toEqual(layout(1, 0, 3, 5));
    expect(resizeBedLayout(rotated, -10, -10)).toMatchObject({ layoutWidth: 1, layoutHeight: 1, rotation: 90 });
  });

  it("prüft Kollisionen und freie Plätze mit der gedrehten Fläche", () => {
    const rotated = { ...layout(1, 0), rotation: 90 };

    expect(rectanglesOverlap(rotated, layout(0, 0, 1, 4))).toBe(false);
    expect(rectanglesOverlap(rotated, layout(2, 0, 1, 1))).toBe(true);
    expect(findAvailableBedLayout([rotated])).toEqual(layout(3, 0));
  });

  it("akzeptiert 2×3 und begrenzte Höhen bis 100 beim Skalieren", () => {
    expect(resizeBedLayout(layout(0, 0, 4, 2), -2, 1)).toEqual(layout(0, 0, 2, 3));
    expect(resizeBedLayout(layout(0, 95, 2, 2), 0, 20)).toEqual(layout(0, 95, 2, 5));
  });

  it("begrenzt Wege auf die maximale Rasterhöhe beim Skalieren", () => {
    expect(resizeBedLayout(layout(0, 0, 2, 2), 0, 50, PATH_MIN_WIDTH, PATH_MAX_HEIGHT))
      .toEqual(layout(0, 0, 2, 52));
    expect(resizeBedLayout(layout(0, 0, 2, 2), 0, 1000, PATH_MIN_WIDTH, PATH_MAX_HEIGHT, 800, 100))
      .toEqual(layout(0, 0, 2, PATH_MAX_HEIGHT));
  });

  it("lehnt eine Drehung ab, deren belegte Fläche nicht ins Raster passt", () => {
    const tall = layout(0, 0, 2, 100);

    expect(rotateBedLayout(tall, 1)).toEqual(tall);
    expect(rotateBedLayout(tall, 2)).toEqual({ ...tall, rotation: 180 });
    expect(getLayoutFootprint(rotateBedLayout(layout(0, 0, 2, 3), 1))).toMatchObject({ layoutWidth: 3, layoutHeight: 2 });
  });

  it("berücksichtigt variable Spaltenzahlen bis zu 50 Feldern", () => {
    expect(moveBedLayout(layout(0, 0, 4, 2), 100, 0, 40, 50)).toEqual(layout(46, 0, 4, 2));
    expect(findAvailableBedLayout([layout(0, 0, 48, 2)], 2, 2, 40, 50)).toEqual(layout(48, 0, 2, 2));
  });

  it("berücksichtigt eine kleinere abgeleitete Gartenlänge", () => {
    expect(moveBedLayout(layout(0, 20, 2, 3), 0, 10, 24)).toEqual(layout(0, 21, 2, 3));
    expect(resizeBedLayout(layout(0, 20, 2, 2), 0, 10, 1, 100, 24)).toEqual(layout(0, 20, 2, 4));
    const wide = layout(0, 0, 12, 2);
    expect(rotateBedLayout(wide, 1, 6)).toEqual(wide);
    expect(() => findAvailableBedLayout([layout(0, 0, 12, 24)], 4, 2, 24)).toThrow("Kein freier Platz");
  });
});
