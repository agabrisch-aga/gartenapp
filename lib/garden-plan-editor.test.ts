import { describe, expect, it } from "vitest";
import { getLayoutFootprint, rectanglesOverlap, type BedLayout } from "./bed-layout";
import {
  createArrangementSuggestion,
  findNearestAvailableLayout,
  getDuplicateName,
  haveLayoutAssignmentsChanged,
  resolveGardenLayoutAssignments,
  snapLayoutToNeighbors,
  type EditorLayoutEntry,
} from "./garden-plan-editor";

function layout(x: number, y: number, width = 4, height = 2): BedLayout {
  return { layoutX: x, layoutY: y, layoutWidth: width, layoutHeight: height };
}

function entry(id: string, elementType: "bed" | "path", value: BedLayout): EditorLayoutEntry {
  return {
    key: `${elementType}:${id}`,
    elementType,
    id,
    name: id,
    createdAt: "2026-01-01T00:00:00Z",
    layout: value,
  };
}

describe("garden plan editor", () => {
  it("erzeugt einen kompakten Vorschlag ohne Kollisionen und mit erhaltenen Größen", () => {
    const entries = [
      entry("a", "bed", layout(8, 8, 4, 2)),
      entry("b", "path", layout(2, 3, 2, 1)),
      entry("c", "bed", { ...layout(0, 12, 2, 3), rotation: 90 }),
    ];
    const suggestion = createArrangementSuggestion(entries, 24);

    expect(suggestion).toHaveLength(3);
    for (const [index, assignment] of suggestion.entries()) {
      const original = entries.find((item) => item.id === assignment.id);
      expect(original).toBeDefined();
      const actualSize = getLayoutFootprint(assignment.layout);
      const originalSize = getLayoutFootprint(original!.layout);
      expect([actualSize.layoutWidth, actualSize.layoutHeight]).toEqual([originalSize.layoutWidth, originalSize.layoutHeight]);
      for (const other of suggestion.slice(index + 1)) {
        expect(rectanglesOverlap(assignment.layout, other.layout)).toBe(false);
      }
    }
  });

  it("findet für ein Duplikat den nächsten freien Platz und erhält die Drehung", () => {
    const source = { ...layout(0, 0, 4, 2), rotation: 90 };
    const result = findNearestAvailableLayout([layout(2, 0, 2, 4), layout(0, 4)], source, 24);

    expect(rectanglesOverlap(result, layout(2, 0, 2, 4))).toBe(false);
    expect(rectanglesOverlap(result, layout(0, 4))).toBe(false);
    expect(result.rotation).toBe(90);
    expect(getLayoutFootprint(result)).toEqual(getLayoutFootprint(source));
  });

  it("vergibt eindeutige Kopienamen unabhängig von Groß-/Kleinschreibung", () => {
    expect(getDuplicateName("Tomaten", ["Tomaten", "tomaten kopie"])).toBe("Tomaten Kopie 2");
    expect(getDuplicateName("Tomaten", [])).toBe("Tomaten Kopie");
    expect(getDuplicateName("x".repeat(100), [])).toHaveLength(100);
    expect(getDuplicateName("x".repeat(100), ["x".repeat(94) + " Kopie"])).toHaveLength(100);
  });

  it("rastet Kanten ein und liefert eine vertikale und horizontale Hilfslinie", () => {
    const result = snapLayoutToNeighbors(layout(4, 4, 2, 2), [layout(0, 0, 3, 3)], 24);

    expect(result.layout.layoutX).toBe(3);
    expect(result.layout.layoutY).toBe(3);
    expect(result.guides).toEqual([
      { axis: "x", position: 3, start: 0, end: 5 },
      { axis: "y", position: 3, start: 0, end: 5 },
    ]);
  });

  it("weist unbekannte Elemente, Rasterverletzungen und Kollisionen in gebündelten Layouts ab", () => {
    const items = [
      { id: "a", elementType: "bed" as const, name: "A", createdAt: "2026-01-01T00:00:00Z", ...layout(0, 0) },
      { id: "b", elementType: "bed" as const, name: "B", createdAt: "2026-01-01T00:00:00Z", ...layout(4, 0) },
    ];
    expect(() => resolveGardenLayoutAssignments(items, [{ elementType: "bed", id: "fehlt", layout: layout(0, 2) }], 24)).toThrow("nicht gefunden");
    expect(() => resolveGardenLayoutAssignments(items, [{ elementType: "bed", id: "a", layout: layout(0, 23, 2, 2) }], 24)).toThrow("Gartenraster");
    expect(() => resolveGardenLayoutAssignments(items, [{ elementType: "bed", id: "a", layout: layout(4, 0) }], 24)).toThrow("überlappen");
    expect(resolveGardenLayoutAssignments(items, [{ elementType: "bed", id: "a", layout: layout(0, 2) }], 24)[0].layoutY).toBe(2);
  });

  it("erkennt tatsächliche Layout-Änderungen", () => {
    const before = [{ elementType: "bed" as const, id: "a", layout: layout(0, 0) }];
    expect(haveLayoutAssignmentsChanged(before, before)).toBe(false);
    expect(haveLayoutAssignmentsChanged(before, [{ ...before[0], layout: layout(1, 0) }])).toBe(true);
  });
});
