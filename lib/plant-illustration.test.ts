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
    expect(getPlantIllustrationVariant("Black Cherry", "🍅")).toBe("tomato-black-cherry");
    expect(getPlantIllustrationVariant("Blumenstrauß", "🌸")).toBe("flower");
  });

  it("unterscheidet die Tomatensorten des Owngrown-Sets", () => {
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Balkonzauber")).toBe("tomato-balkonzauber");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Gelbe Birnenförmige")).toBe("tomato-yellow-pear");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "San Marzano 2")).toBe("tomato-san-marzano");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Ananas")).toBe("tomato-pineapple");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Green Zebra")).toBe("tomato-green-zebra");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Black Cherry")).toBe("tomato-black-cherry");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Tigerella")).toBe("tomato-tigerella");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Matina")).toBe("tomato-matina");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Mexican Honey")).toBe("tomato-mexican-honey");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Roma")).toBe("tomato-roma");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Golden Currant")).toBe("tomato-golden-currant");
    expect(getPlantIllustrationVariant("Tomate", "🍅", "Red Marble")).toBe("tomato-red-marble");
  });

  it("erkennt auch Chili und Paprika außerhalb des Owngrown-Sets", () => {
    expect(getPlantIllustrationVariant("Chili", "🌶️")).toBe("chili");
    expect(getPlantIllustrationVariant("Jalapeño", "🌶️")).toBe("chili");
    expect(getPlantIllustrationVariant("Paprika", "🫑")).toBe("pepper");
  });

  it("verwendet für unbekannte Pflanzen eine Dezentspross-Illustration", () => {
    expect(getPlantIllustrationVariant("Meine Pflanze", "🌱")).toBe("sprout");
    expect(getPlantIllustrationVariant("", "🌱")).toBe("sprout");
  });
});
