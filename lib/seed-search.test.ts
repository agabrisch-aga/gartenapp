import { describe, expect, it } from "vitest";
import type { Seed } from "@/types";
import { searchSeeds } from "./seed-search";

const seeds = [
  { id: "seed-1", name: "Tomate Black Cherry", category: "Tomate", variety: "Black Cherry", location: "Kühlschrank", quantity: 12 },
  { id: "seed-2", name: "Tomate Primabella", category: "Tomate", variety: "Primabella", location: "Gartenschrank", quantity: 5 },
  { id: "seed-3", name: "Basilikum", category: "Kraut", variety: null, location: null, quantity: 20 },
] as Seed[];

describe("searchSeeds", () => {
  it("schlägt beim Tippen passende Saatgutnamen und Sorten vor", () => {
    const result = searchSeeds(seeds, "bla");

    expect(result.matches[0]?.id).toBe("seed-1");
    expect(result.matches[0]?.name).toBe("Tomate Black Cherry");
    expect(searchSeeds(seeds, "BLACK").matches.map((seed) => seed.id)).toEqual(["seed-1"]);
  });

  it("durchsucht auch Kategorie und Lagerort ohne Groß-/Kleinschreibung", () => {
    expect(searchSeeds(seeds, "KRAUT").matches.map((seed) => seed.id)).toEqual(["seed-3"]);
    expect(searchSeeds(seeds, "kühl").matches.map((seed) => seed.id)).toEqual(["seed-1"]);
    expect(searchSeeds(seeds, " ").total).toBe(0);
  });

  it("priorisiert Prefix-Treffer und begrenzt die Ergebnisliste", () => {
    const manySeeds = [
      { ...seeds[0], id: "seed-contains", name: "Tomate Black Cherry", variety: null },
      ...Array.from({ length: 10 }, (_, index) => ({ ...seeds[1], id: `seed-${index + 5}`, name: `Black ${index}`, variety: null })),
    ] as Seed[];
    const result = searchSeeds(manySeeds, "black");

    expect(result.matches).toHaveLength(8);
    expect(result.total).toBe(11);
    expect(result.matches.every((seed) => seed.name.toLocaleLowerCase("de").startsWith("black"))).toBe(true);
    expect(result.matches.some((seed) => seed.id === "seed-contains")).toBe(false);
  });
});
