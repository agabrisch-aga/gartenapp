import { describe, expect, it } from "vitest";
import { rectanglesOverlap, type BedLayout } from "./bed-layout";
import {
  formatGridLength,
  getGardenPlanEntries,
  getGardenPlanLists,
  layoutFormValueToLayout,
  layoutToFormValue,
} from "./garden-plan-layout";
import type { BedWithPlants, GardenPath } from "@/types";

function layout(x: number, y: number, width = 4, height = 2): BedLayout {
  return { layoutX: x, layoutY: y, layoutWidth: width, layoutHeight: height };
}

function bed(id: string, name: string, value?: BedLayout) {
  return {
    id,
    name,
    createdAt: "2026-01-01T00:00:00Z",
    plants: [],
    ...value,
  } as unknown as BedWithPlants;
}

function path(id: string, name: string, value?: BedLayout) {
  return {
    id,
    name,
    surface: "kies",
    createdAt: "2026-01-02T00:00:00Z",
    ...value,
  } as unknown as GardenPath;
}

describe("garden plan layout", () => {
  it("ordnet Beete und Wege gemeinsam ohne Überschneidungen an", () => {
    const entries = getGardenPlanEntries(
      [bed("b", "Beet"), bed("c", "Kräuter")],
      [path("p", "Hauptweg")],
    );
    const pathEntry = entries.find((entry) => entry.bed.elementType === "path");
    expect(pathEntry?.layout.layoutWidth).toBe(2);
    expect(pathEntry?.layout.layoutHeight).toBe(1);
    for (let index = 0; index < entries.length; index += 1) {
      for (let other = index + 1; other < entries.length; other += 1) {
        expect(rectanglesOverlap(entries[index].layout, entries[other].layout)).toBe(false);
      }
    }
  });

  it("berücksichtigt einen gespeicherten Weg bei der Beetplatzierung", () => {
    const entries = getGardenPlanEntries(
      [bed("b", "Beet")],
      [path("p", "Weg", layout(0, 0))],
    );
    const bedEntry = entries.find((entry) => entry.bed.elementType === "bed");
    expect(bedEntry?.layout.layoutX).toBe(4);
  });

  it("plant Objekte mit ihren Standardmaßen und listen sie getrennt von Wegen", () => {
    const sack = { ...path("sack", "Kräutersack"), objectType: "plant_sack" } as GardenPath;
    const lists = getGardenPlanLists([], [sack]);
    const entry = lists.entries.find((item) => item.bed.elementType === "object");
    expect(entry?.layout).toMatchObject({ layoutWidth: 1, layoutHeight: 1 });
    expect(lists.objects.map((object) => object.id)).toEqual(["sack"]);
    expect(lists.paths).toEqual([]);
  });

  it("formatiert Maßstabsangaben und rundet Layout-Formularwerte", () => {
    expect(formatGridLength(4, 25)).toBe("100 cm");
    expect(formatGridLength(1, 41.6667)).toBe("41,67 cm");
    expect(formatGridLength(1, null)).toBe("1 Feld");
    expect(formatGridLength(2, null)).toBe("2 Felder");
    const value = layoutToFormValue(layout(2, 3, 4, 1));
    expect(layoutFormValueToLayout(value)).toEqual(layout(2, 3, 4, 1));
  });
});
