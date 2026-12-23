import { describe, expect, it } from "vitest";
import { filterPlantLibrary, findPlantLibraryEntry, plantLibrary } from "./plant-library";

describe("filterPlantLibrary", () => {
  it("liefert ohne Suchbegriff den gesamten Katalog", () => {
    expect(filterPlantLibrary("")).toHaveLength(plantLibrary.length);
  });

  it("filtert nach Pflanzenname", () => {
    expect(filterPlantLibrary("Tomate").some((plant) => plant.name === "Tomate")).toBe(true);
  });

  it("filtert auch nach Begleitpflanze", () => {
    expect(filterPlantLibrary("Lavendel").some((plant) => plant.name === "Erdbeere")).toBe(true);
  });

  it("liefert leer bei unbekannten Begriffen", () => {
    expect(filterPlantLibrary("gibt-es-nicht")).toHaveLength(0);
  });
});

describe("findPlantLibraryEntry", () => {
  it("findet auch Sorten- und Zuschlagnamen", () => {
    expect(findPlantLibraryEntry("Tomate Primabella")?.id).toBe("tomate");
    expect(findPlantLibraryEntry("Unbekannte Pflanze")).toBeUndefined();
    expect(findPlantLibraryEntry("a")).toBeUndefined();
  });
});

describe("Kulturzeiten", () => {
  it("definiert für jede Bibliothekspflanze gültige Monatsbereiche", () => {
    for (const plant of plantLibrary) {
      const ranges = Object.values(plant.cultivation);
      expect(ranges.length).toBeGreaterThan(0);
      for (const range of ranges) {
        expect(range.start).toBeGreaterThanOrEqual(1);
        expect(range.end).toBeLessThanOrEqual(12);
        expect(range.start).toBeLessThanOrEqual(range.end);
      }
    }
  });
});
