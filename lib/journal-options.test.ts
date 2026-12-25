import { describe, expect, it } from "vitest";
import type { Plant, Seed } from "@/types";
import { createJournalOptions, searchJournalOptions } from "./journal-options";

const plants = [
  { id: "plant-1", name: "Tomate", emoji: "🍅", category: "Fruchtgemüse", variety: "Primabella" },
  { id: "plant-2", name: "Basilikum", emoji: "🌿", category: "Kraut", variety: null },
] as Plant[];

const seeds = [
  { id: "seed-1", name: "Tomate", category: "Fruchtgemüse", variety: "Golden Queen", location: "Kühlschrank" },
  { id: "seed-2", name: "Karotte", category: "Wurzelgemüse", variety: "Rodelika", location: "Gartenschrank" },
] as Seed[];

describe("journal options", () => {
  it("kombiniert Pflanzen und Saatgut mit eindeutiger Herkunft", () => {
    const options = createJournalOptions(plants, seeds);

    expect(options).toHaveLength(4);
    expect(options.find((option) => option.id === "plant-1")).toMatchObject({ kind: "plant", emoji: "🍅" });
    expect(options.find((option) => option.id === "seed-1")).toMatchObject({ kind: "seed", emoji: "🍅" });
  });

  it("sucht ohne Groß-/Kleinschreibung über Name, Sorte, Kategorie und Lagerort", () => {
    const options = createJournalOptions(plants, seeds);

    expect(searchJournalOptions(options, "tomate").total).toBe(2);
    expect(searchJournalOptions(options, "golden").matches.map((option) => option.id)).toEqual(["seed-1"]);
    expect(searchJournalOptions(options, "WURZEL").matches.map((option) => option.id)).toEqual(["seed-2"]);
    expect(searchJournalOptions(options, "kühl").matches.map((option) => option.id)).toEqual(["seed-1"]);
    expect(searchJournalOptions(options, " ").total).toBe(0);
  });

  it("begrenzt die angezeigten Treffer und meldet die Gesamtzahl", () => {
    const options = createJournalOptions(
      Array.from({ length: 12 }, (_, index) => ({ ...plants[0], id: `plant-${index}` })),
      [],
    );
    const result = searchJournalOptions(options, "tomate");

    expect(result.matches).toHaveLength(8);
    expect(result.total).toBe(12);
  });
});
