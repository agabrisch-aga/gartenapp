import { describe, expect, it } from "vitest";
import {
  findPhotoPlanCollisions,
  photoPlanImportSchema,
  photoPlanSchema,
  type PhotoPlan,
} from "./garden-photo";

function validPlan(): PhotoPlan {
  return {
    version: 1,
    summary: "Testplan",
    warnings: [],
    scaleConfidence: "niedrig",
    elements: [
      {
        id: "bed-1",
        elementType: "bed",
        name: "Tomatenbeet",
        color: "#A64429",
        surface: "erde",
        layoutX: 0,
        layoutY: 0,
        layoutWidth: 4,
        layoutHeight: 2,
        confidence: "mittel",
        note: null,
        plants: [{ name: "Tomate", emoji: "🍅" }],
      },
      {
        id: "path-1",
        elementType: "path",
        name: "Hauptweg",
        color: "#059669",
        surface: "kies",
        layoutX: 4,
        layoutY: 0,
        layoutWidth: 2,
        layoutHeight: 4,
        confidence: "hoch",
        note: null,
        plants: [],
      },
    ],
  };
}

describe("garden photo plan", () => {
  it("akzeptiert einen gültigen Plan und eine gültige Auswahl", () => {
    const plan = photoPlanSchema.parse(validPlan());
    expect(plan.elements).toHaveLength(2);
    expect(photoPlanImportSchema.safeParse({ plan, selected: ["bed-1"] }).success).toBe(true);
    expect(findPhotoPlanCollisions(plan)).toEqual([]);
  });

  it("lehnt ungültige Breiten, Pflanzen auf Wegen und doppelte IDs ab", () => {
    const narrow = validPlan();
    narrow.elements[0].layoutWidth = 2;
    expect(photoPlanSchema.safeParse(narrow).success).toBe(false);

    const pathPlants = validPlan();
    pathPlants.elements[1].plants = [{ name: "Tomate", emoji: "🍅" }];
    expect(photoPlanSchema.safeParse(pathPlants).success).toBe(false);

    const duplicateIds = validPlan();
    duplicateIds.elements[1].id = "bed-1";
    expect(photoPlanSchema.safeParse(duplicateIds).success).toBe(false);
  });

  it("erkennt Kollisionen nur in der ausgewählten Teilmenge", () => {
    const plan = validPlan();
    plan.elements[1].layoutX = 2;
    expect(findPhotoPlanCollisions(plan)).toHaveLength(1);
    expect(findPhotoPlanCollisions(plan, new Set(["bed-1"]))).toEqual([]);
    expect(photoPlanImportSchema.safeParse({ plan, selected: ["unbekannt"] }).success).toBe(false);
  });

  it("lehnt Elemente außerhalb des Rasters ab", () => {
    const plan = validPlan();
    plan.elements[0].layoutX = 10;
    expect(photoPlanSchema.safeParse(plan).success).toBe(false);
  });
});
