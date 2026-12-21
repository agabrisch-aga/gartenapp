import { describe, expect, it } from "vitest";
import {
  monthlyHarvestTotals,
  plantHarvestTotals,
  totalHarvestQuantity,
} from "./harvest-stats";

describe("totalHarvestQuantity", () => {
  it("summiert alle Ernte-Mengen", () => {
    expect(totalHarvestQuantity([{ quantity: 1.5 }, { quantity: 2 }, { quantity: 0.5 }])).toBe(4);
  });
});

describe("monthlyHarvestTotals", () => {
  it("aggregiert Mengen nach Kalendermonat", () => {
    const result = monthlyHarvestTotals(
      [
        { date: "2026-02-10", quantity: 2 },
        { date: "2026-04-01", quantity: 1.5 },
        { date: "2026-05-01", quantity: 5 },
      ],
      3,
      new Date(2026, 3, 15),
    );

    expect(result.map((item) => item.month)).toEqual(["2026-02", "2026-03", "2026-04"]);
    expect(result.map((item) => item.total)).toEqual([2, 0, 1.5]);
  });
});

describe("plantHarvestTotals", () => {
  it("aggregiert und sortiert nach Pflanze", () => {
    const result = plantHarvestTotals([
      {
        plantId: "plant-1",
        date: "2026-04-01",
        quantity: 1,
        plant: { name: "Tomate", emoji: "🍅" },
      },
      {
        plantId: "plant-2",
        date: "2026-04-02",
        quantity: 2,
        plant: { name: "Gurke", emoji: "🥒" },
      },
      {
        plantId: "plant-1",
        date: "2026-04-03",
        quantity: 2,
        plant: { name: "Tomate", emoji: "🍅" },
      },
    ]);

    expect(result[0]).toMatchObject({ plantId: "plant-1", total: 3 });
    expect(result[1]).toMatchObject({ plantId: "plant-2", total: 2 });
  });
});
