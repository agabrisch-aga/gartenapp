import { findPlantLibraryEntry } from "./plant-library";

export const plantIllustrationVariants = [
  "tomato",
  "basil",
  "cucumber",
  "lettuce",
  "radish",
  "carrot",
  "pumpkin",
  "bean",
  "strawberry",
  "lavender",
  "parsley",
  "kohlrabi",
  "herb",
  "flower",
  "fruit",
  "vegetable",
  "sprout",
] as const;

export type PlantIllustrationVariant = (typeof plantIllustrationVariants)[number];

const libraryVariants: Record<string, PlantIllustrationVariant> = {
  tomate: "tomato",
  basilikum: "basil",
  gurke: "cucumber",
  salat: "lettuce",
  radieschen: "radish",
  karotte: "carrot",
  kuerbis: "pumpkin",
  bohne: "bean",
  erdbeere: "strawberry",
  lavendel: "lavender",
  petersilie: "parsley",
  kohlrabi: "kohlrabi",
};

const keywordVariants: Array<readonly [string, PlantIllustrationVariant]> = [
  ["tomate", "tomato"],
  ["basilikum", "basil"],
  ["gurke", "cucumber"],
  ["zucchini", "cucumber"],
  ["salat", "lettuce"],
  ["radieschen", "radish"],
  ["karotte", "carrot"],
  ["möhre", "carrot"],
  ["möhren", "carrot"],
  ["kürbis", "pumpkin"],
  ["kuerbis", "pumpkin"],
  ["pumpkin", "pumpkin"],
  ["bohne", "bean"],
  ["erdbeere", "strawberry"],
  ["lavendel", "lavender"],
  ["petersilie", "parsley"],
  ["kohlrabi", "kohlrabi"],
  ["brokkoli", "vegetable"],
  ["blumenkohl", "vegetable"],
  ["paprika", "vegetable"],
  ["peperoni", "vegetable"],
  ["chili", "vegetable"],
  ["mais", "vegetable"],
  ["kartoffel", "vegetable"],
  ["zwiebel", "vegetable"],
  ["knoblauch", "vegetable"],
  ["blume", "flower"],
  ["blumen", "flower"],
  ["rose", "flower"],
  ["tulpe", "flower"],
  ["sonnenblume", "flower"],
  ["glockenblume", "flower"],
  ["apfel", "fruit"],
  ["birne", "fruit"],
  ["kirsche", "fruit"],
  ["traube", "fruit"],
  ["wein", "fruit"],
  ["minze", "herb"],
  ["rosmarin", "herb"],
  ["thymian", "herb"],
  ["schnittlauch", "herb"],
  ["kraut", "herb"],
  ["kräuter", "herb"],
];

const emojiVariants: Record<string, PlantIllustrationVariant> = {
  "🍅": "tomato",
  "🥕": "carrot",
  "🥬": "lettuce",
  "🥦": "vegetable",
  "🥒": "cucumber",
  "🫑": "vegetable",
  "🌽": "vegetable",
  "🫛": "bean",
  "🎃": "pumpkin",
  "🥔": "vegetable",
  "🧅": "vegetable",
  "🧄": "vegetable",
  "🍓": "strawberry",
  "🍎": "fruit",
  "🍐": "fruit",
  "🍒": "fruit",
  "🍇": "fruit",
  "🌿": "herb",
  "💜": "lavender",
  "🌸": "flower",
  "🌼": "flower",
  "🌷": "flower",
  "🌻": "flower",
  "💐": "flower",
};

export function getPlantIllustrationVariant(name: string, emoji = "🌱"): PlantIllustrationVariant {
  const normalized = name.trim().toLocaleLowerCase("de");
  const libraryPlant = findPlantLibraryEntry(normalized);
  if (libraryPlant) {
    return libraryVariants[libraryPlant.id] ?? "sprout";
  }

  const keywordMatch = keywordVariants.find(([keyword]) => normalized.includes(keyword));
  if (keywordMatch) {
    return keywordMatch[1];
  }

  return emojiVariants[emoji] ?? "sprout";
}
