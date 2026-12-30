import { describe, expect, it } from "vitest";
import { getPlantIllustrationVariant } from "./plant-illustration";

describe("getPlantIllustrationVariant", () => {
  it("nutzt die Motive der Pflanzenbibliothek", () => {
    expect(getPlantIllustrationVariant("Tomate", "🌱")).toBe("tomato");
    expect(getPlantIllustrationVariant("Kürbis", "🎃")).toBe("pumpkin");
    expect(getPlantIllustrationVariant("Lavendel", "💜")).toBe("lavender");
  });

  it("erkennt individuelle Pflanzennamen", () => {
    expect(getPlantIllustrationVariant("Minze im Topf", "🌱")).toBe("herb");
    expect(getPlantIllustrationVariant("Rose", "🌱")).toBe("flower");
    expect(getPlantIllustrationVariant("Brokkoli", "🌱")).toBe("broccoli");
    expect(getPlantIllustrationVariant("Kartoffel", "🥔")).toBe("potato");
    expect(getPlantIllustrationVariant("Zwiebel", "🧅")).toBe("onion");
    expect(getPlantIllustrationVariant("Knoblauch", "🧄")).toBe("garlic");
    expect(getPlantIllustrationVariant("Paprika", "🫑")).toBe("pepper");
    expect(getPlantIllustrationVariant("Mais", "🌽")).toBe("corn");
  });

  it("nutzt bei unbekannten Namen das Pflanzen-Symbol", () => {
    expect(getPlantIllustrationVariant("Black Cherry", "🍅")).toBe("tomato");
    expect(getPlantIllustrationVariant("Blumenstrauß", "🌸")).toBe("flower");
  });

  it("verwendet für unbekannte Pflanzen eine Dezentspross-Illustration", () => {
    expect(getPlantIllustrationVariant("Meine Pflanze", "🌱")).toBe("sprout");
    expect(getPlantIllustrationVariant("", "🌱")).toBe("sprout");
  });
});
