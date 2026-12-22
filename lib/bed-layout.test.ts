import { describe, expect, it } from "vitest";
import {
  findAvailableBedLayout,
  getBedLayoutEntries,
  getSuggestedBedLayout,
  moveBedLayout,
  rectanglesOverlap,
  resizeBedLayout,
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
    expect(resizeBedLayout(layout(0, 0), -10, -10)).toEqual(layout(0, 0, 3, 1));
    expect(resizeBedLayout(layout(9, 0, 3, 2), 10, 20)).toEqual(layout(9, 0, 3, 12));
  });

  it("erkennt nur echte Überschneidungen, nicht angrenzende Beete", () => {
    expect(rectanglesOverlap(layout(0, 0), layout(4, 0))).toBe(false);
    expect(rectanglesOverlap(layout(0, 0), layout(3, 1))).toBe(true);
  });
});
