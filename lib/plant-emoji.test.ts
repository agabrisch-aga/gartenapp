import { describe, expect, it } from "vitest";
import { getPlantEmoji, suggestPlantEmoji } from "./plant-emoji";
import { plantLibrary } from "./plant-library";

describe("plant emoji", () => {
  it("erkennt gängige Gemüse- und Obstnamen", () => {
    expect(suggestPlantEmoji("Tomate Primabella")).toBe("🍅");
    expect(suggestPlantEmoji("Möhren im Hochbeet")).toBe("🥕");
    expect(suggestPlantEmoji("Erdbeeren")).toBe("🍓");
    expect(suggestPlantEmoji("Apfelbaum")).toBe("🍎");
    expect(suggestPlantEmoji("Basilikum")).toBe("🌿");
    expect(suggestPlantEmoji("Bohne")).toBe("🫛");
    expect(suggestPlantEmoji("Lavendel")).toBe("💜");
    expect(suggestPlantEmoji("Kohlrabi")).toBe("🥬");
  });

  it("verwendet für jede Bibliothekspflanze ihr hinterlegtes Symbol", () => {
    for (const plant of plantLibrary) {
      expect(suggestPlantEmoji(plant.name)).toBe(plant.emoji);
    }
  });

  it("verwendet bei unbekannten Namen das allgemeine Pflanzensymbol", () => {
    expect(suggestPlantEmoji("Unbekannte Sorte")).toBe("🌱");
    expect(suggestPlantEmoji("")).toBe("🌱");
  });

  it("behält manuelle Symbole und ergänzt nur das Standardsymbol", () => {
    expect(getPlantEmoji({ name: "Tomate", emoji: "🌱" })).toBe("🍅");
    expect(getPlantEmoji({ name: "Tomate", emoji: "🤩" })).toBe("🤩");
  });
});
