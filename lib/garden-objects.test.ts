import { describe, expect, it } from "vitest";
import { isDirectContainerRelationship, isLayoutInside } from "./garden-containers";
import {
  GARDEN_OBJECT_DEFAULT_LAYOUT,
  GARDEN_OBJECT_LABELS,
  getGardenElementDefaultLayout,
  requiresGardenObjectVolume,
} from "./garden-objects";

describe("garden objects", () => {
  it("definiert Liter-Pflicht und Standardmaße einschließlich einfeldrigem Pflanzsack", () => {
    expect(GARDEN_OBJECT_DEFAULT_LAYOUT.plant_sack).toEqual({ width: 1, height: 1 });
    expect(getGardenElementDefaultLayout("path")).toEqual({ width: 2, height: 1 });
    expect(GARDEN_OBJECT_LABELS.greenhouse).toBe("Gewächshaus");
    expect(GARDEN_OBJECT_LABELS.compost).toBe("Komposthaufen");
    expect(requiresGardenObjectVolume("plant_sack")).toBe(true);
    expect(requiresGardenObjectVolume("pot")).toBe(true);
    expect(requiresGardenObjectVolume("barrel")).toBe(true);
    expect(requiresGardenObjectVolume("greenhouse")).toBe(false);
    expect(requiresGardenObjectVolume("compost")).toBe(false);
  });

  it("erkennt nur gültige Pflanzsack-Behälter", () => {
    const sack = { elementType: "object" as const, id: "sack", objectType: "plant_sack", containerBedId: "bed-1", containerObjectId: null };
    expect(isDirectContainerRelationship(sack, { elementType: "bed", id: "bed-1" })).toBe(true);
    expect(isDirectContainerRelationship(sack, { elementType: "bed", id: "other" })).toBe(false);
    expect(isDirectContainerRelationship(
      { ...sack, containerBedId: null, containerObjectId: "house" },
      { elementType: "object", id: "house", objectType: "greenhouse" },
    )).toBe(true);
    expect(isDirectContainerRelationship(
      { ...sack, containerBedId: null, containerObjectId: "pot" },
      { elementType: "object", id: "pot", objectType: "pot" },
    )).toBe(false);
  });

  it("prüft vollständiges Containment statt beliebiger Überlappungen", () => {
    const parent = { layoutX: 2, layoutY: 2, layoutWidth: 4, layoutHeight: 3 };
    expect(isLayoutInside({ layoutX: 3, layoutY: 3, layoutWidth: 1, layoutHeight: 1 }, parent)).toBe(true);
    expect(isLayoutInside({ layoutX: 1, layoutY: 3, layoutWidth: 1, layoutHeight: 1 }, parent)).toBe(false);
    expect(isLayoutInside({ layoutX: 5, layoutY: 4, layoutWidth: 2, layoutHeight: 1 }, parent)).toBe(false);
  });
});
