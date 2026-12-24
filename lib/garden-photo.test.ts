import { describe, expect, it } from "vitest";
import {
  findPhotoPlanCollisions,
  getPhotoPlanGridError,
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

  it("akzeptiert freie Beet- und Weggrößen bis zu den Rastergrenzen", () => {
    const plan = validPlan();
    plan.elements[0].layoutWidth = 2;
    plan.elements[0].layoutHeight = 3;
    expect(photoPlanSchema.safeParse(plan).success).toBe(true);

    plan.elements[0].layoutHeight = 800;
    expect(photoPlanSchema.safeParse(plan).success).toBe(true);

    plan.elements[0].layoutHeight = 801;
    expect(photoPlanSchema.safeParse(plan).success).toBe(false);

    const tallPath = validPlan();
    tallPath.elements[1].layoutHeight = 800;
    expect(photoPlanSchema.safeParse(tallPath).success).toBe(true);
    tallPath.elements[1].layoutHeight = 801;
    expect(photoPlanSchema.safeParse(tallPath).success).toBe(false);
  });

  it("lehnt ungültige Breiten, Pflanzen auf Wegen und doppelte IDs ab", () => {
    const narrow = validPlan();
    narrow.elements[0].layoutWidth = 0;
    expect(photoPlanSchema.safeParse(narrow).success).toBe(false);

    const pathPlants = validPlan();
    pathPlants.elements[1].plants = [{ name: "Tomate", emoji: "🍅" }];
    expect(photoPlanSchema.safeParse(pathPlants).success).toBe(false);

    const duplicateIds = validPlan();
    duplicateIds.elements[1].id = "bed-1";
    expect(photoPlanSchema.safeParse(duplicateIds).success).toBe(false);
  });

  it("prüft Foto-Elemente gegen die abgeleiteten Gartenmaße", () => {
    const plan = validPlan();
    plan.elements[0].layoutY = 23;
    plan.elements[0].layoutHeight = 2;

    expect(getPhotoPlanGridError(plan, 24, 12)).toContain("24 Zeilen");
    expect(getPhotoPlanGridError(plan, 24, 12, new Set(["path-1"]))).toBeNull();

    plan.elements[0].layoutY = 0;
    plan.elements[0].layoutX = 10;
    expect(getPhotoPlanGridError(plan, 24, 12)).toContain("12 Spalten");
    expect(getPhotoPlanGridError(plan, 24, 50)).toBeNull();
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
    plan.elements[0].layoutX = 99;
    expect(photoPlanSchema.safeParse(plan).success).toBe(false);
  });
});
