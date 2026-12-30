import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlantIllustration } from "@/components/garden/plant-illustration";
import type { PlantIllustrationVariant } from "@/lib/plant-illustration";

const cases: Array<{ name: string; emoji: string; variant: PlantIllustrationVariant }> = [
  { name: "Tomate", emoji: "🍅", variant: "tomato" },
  { name: "Basilikum", emoji: "🌿", variant: "basil" },
  { name: "Gurke", emoji: "🥒", variant: "cucumber" },
  { name: "Salat", emoji: "🥬", variant: "lettuce" },
  { name: "Radieschen", emoji: "🌱", variant: "radish" },
  { name: "Karotte", emoji: "🥕", variant: "carrot" },
  { name: "Kürbis", emoji: "🎃", variant: "pumpkin" },
  { name: "Bohne", emoji: "🫛", variant: "bean" },
  { name: "Erdbeere", emoji: "🍓", variant: "strawberry" },
  { name: "Lavendel", emoji: "💜", variant: "lavender" },
  { name: "Petersilie", emoji: "🌿", variant: "parsley" },
  { name: "Kohlrabi", emoji: "🌱", variant: "kohlrabi" },
  { name: "Kartoffel", emoji: "🥔", variant: "potato" },
  { name: "Zwiebel", emoji: "🧅", variant: "onion" },
  { name: "Knoblauch", emoji: "🧄", variant: "garlic" },
  { name: "Paprika", emoji: "🫑", variant: "pepper" },
  { name: "Mais", emoji: "🌽", variant: "corn" },
  { name: "Minze", emoji: "🌿", variant: "herb" },
  { name: "Rose", emoji: "🌸", variant: "flower" },
  { name: "Apfel", emoji: "🍎", variant: "fruit" },
  { name: "Brokkoli", emoji: "🥦", variant: "broccoli" },
  { name: "Meine Pflanze", emoji: "🌱", variant: "sprout" },
];

describe("PlantIllustration", () => {
  it.each(cases)("rendert das Motiv $variant ohne Fehler", ({ name, emoji, variant }) => {
    const html = renderToStaticMarkup(<PlantIllustration plantName={name} emoji={emoji} />);
    expect(html).toContain(`data-plant-illustration="${variant}"`);
    expect(html).toContain("<svg");
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("undefined");
  });
});
