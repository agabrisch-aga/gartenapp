import { describe, expect, it } from "vitest";
import { getPlantEmoji, suggestPlantEmoji } from "./plant-emoji";

describe("plant emoji", () => {
  it("erkennt gängige Gemüse- und Obstnamen", () => {
    expect(suggestPlantEmoji("Tomate Primabella")).toBe("🍅");
    expect(suggestPlantEmoji("Möhren im Hochbeet")).toBe("🥕");
    expect(suggestPlantEmoji("Erdbeeren")).toBe("🍓");
    expect(suggestPlantEmoji("Apfelbaum")).toBe("🍎");
    expect(suggestPlantEmoji("Basilikum")).toBe("🌿");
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
