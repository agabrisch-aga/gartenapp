import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlantIllustration } from "@/components/garden/plant-illustration";
import type { PlantIllustrationVariant } from "@/lib/plant-illustration";

const cases: Array<{ name: string; emoji: string; variant: PlantIllustrationVariant; variety?: string }> = [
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
  { name: "Tomate", emoji: "🍅", variant: "tomato-balkonzauber", variety: "Balkonzauber" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-yellow-pear", variety: "Gelbe Birnenförmige" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-san-marzano", variety: "San Marzano 2" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-pineapple", variety: "Ananas" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-green-zebra", variety: "Green Zebra" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-black-cherry", variety: "Black Cherry" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-tigerella", variety: "Tigerella" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-matina", variety: "Matina" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-mexican-honey", variety: "Mexican Honey" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-roma", variety: "Roma" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-golden-currant", variety: "Golden Currant" },
  { name: "Tomate", emoji: "🍅", variant: "tomato-red-marble", variety: "Red Marble" },
];

describe("PlantIllustration", () => {
  it.each(cases)("rendert das Motiv $variant ohne Fehler", ({ name, emoji, variant, variety }) => {
    const html = renderToStaticMarkup(<PlantIllustration plantName={name} emoji={emoji} variety={variety} />);
    expect(html).toContain(`data-plant-illustration="${variant}"`);
    expect(html).toContain("<svg");
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("undefined");
  });

  it("verwendet Sortenfarben auch außerhalb des Owngrown-Sets", () => {
    const tomato = renderToStaticMarkup(<PlantIllustration plantName="Tomate" emoji="🍅" variety="Black Krim" />);
    expect(tomato).toContain("#6B3A46");

    const chili = renderToStaticMarkup(<PlantIllustration plantName="Chili" emoji="🌶️" variety="Jalapeño" />);
    expect(chili).toContain('data-plant-illustration="chili"');
    expect(chili).toContain("#52765A");
  });
});
