import { describe, expect, it } from "vitest";
import { getBedPlantVisibility } from "./bed-plants";

const plants = [
  { id: "older", name: "Tomate", updatedAt: "2026-12-24T10:00:00.000Z" },
  { id: "newer", name: "Bohne", updatedAt: "2026-12-24T12:00:00.000Z" },
];

describe("getBedPlantVisibility", () => {
  it("zeigt die zuletzt zugewiesene oder bearbeitete Pflanze zuerst", () => {
    const result = getBedPlantVisibility(plants, { layoutX: 0, layoutY: 0, layoutWidth: 1, layoutHeight: 1, rotation: 0 });
    expect(result.visiblePlants.map((plant) => plant.id)).toEqual(["newer"]);
    expect(result.hiddenPlants).toBe(1);
  });

  it("begrenzt die sichtbaren Symbole auf acht und erhält die Reihenfolge bei gleichen Zeitstempeln", () => {
    const many = Array.from({ length: 10 }, (_, index) => ({ id: `plant-${index}`, updatedAt: "2026-12-24T12:00:00.000Z" }));
    const result = getBedPlantVisibility(many, { layoutX: 0, layoutY: 0, layoutWidth: 4, layoutHeight: 3, rotation: 0 });
    expect(result.visiblePlants.map((plant) => plant.id)).toEqual(many.slice(0, 8).map((plant) => plant.id));
    expect(result.hiddenPlants).toBe(2);
  });

  it("verwendet ohne Layout weiterhin höchstens sieben Symbole", () => {
    const many = Array.from({ length: 9 }, (_, index) => ({ id: `plant-${index}`, updatedAt: "2026-12-24T12:00:00.000Z" }));
    const result = getBedPlantVisibility(many);
    expect(result.visiblePlants).toHaveLength(7);
    expect(result.hiddenPlants).toBe(2);
  });
});
