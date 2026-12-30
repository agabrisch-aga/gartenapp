import { findPlantLibraryEntry } from "./plant-library";

export const plantIllustrationVariants = [
  "tomato",
  "tomato-balkonzauber",
  "tomato-yellow-pear",
  "tomato-san-marzano",
  "tomato-pineapple",
  "tomato-green-zebra",
  "tomato-black-cherry",
  "tomato-tigerella",
  "tomato-matina",
  "tomato-mexican-honey",
  "tomato-roma",
  "tomato-golden-currant",
  "tomato-red-marble",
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
  "potato",
  "onion",
  "garlic",
  "broccoli",
  "pepper",
  "chili",
  "corn",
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

const varietyVariants: Array<readonly [string, PlantIllustrationVariant]> = [
  ["balkonzauber", "tomato-balkonzauber"],
  ["balcony magic", "tomato-balkonzauber"],
  ["yellow pear", "tomato-yellow-pear"],
  ["gelbe birnen", "tomato-yellow-pear"],
  ["san marzano", "tomato-san-marzano"],
  ["ananas", "tomato-pineapple"],
  ["pineapple", "tomato-pineapple"],
  ["green zebra", "tomato-green-zebra"],
  ["black cherry", "tomato-black-cherry"],
  ["black-cherry", "tomato-black-cherry"],
  ["tigerella", "tomato-tigerella"],
  ["matina", "tomato-matina"],
  ["mexican honey", "tomato-mexican-honey"],
  ["roma", "tomato-roma"],
  ["golden currant", "tomato-golden-currant"],
  ["goldene johannisbeere", "tomato-golden-currant"],
  ["red marble", "tomato-red-marble"],
];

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
  ["brokkoli", "broccoli"],
  ["blumenkohl", "vegetable"],
  ["chili", "chili"],
  ["cayenne", "chili"],
  ["jalapeno", "chili"],
  ["jalapeño", "chili"],
  ["habanero", "chili"],
  ["scotch", "chili"],
  ["thai", "chili"],
  ["serrano", "chili"],
  ["chipotle", "chili"],
  ["ghost", "chili"],
  ["carolina", "chili"],
  ["paprika", "pepper"],
  ["peperoni", "chili"],
  ["mais", "corn"],
  ["corn", "corn"],
  ["kartoffel", "potato"],
  ["zwiebel", "onion"],
  ["knoblauch", "garlic"],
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
  "🥦": "broccoli",
  "🥒": "cucumber",
  "🫑": "pepper",
  "🌶️": "chili",
  "🌽": "corn",
  "🫛": "bean",
  "🎃": "pumpkin",
  "🥔": "potato",
  "🧅": "onion",
  "🧄": "garlic",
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

export function getPlantIllustrationVariant(name: string, emoji = "🌱", variety?: string | null): PlantIllustrationVariant {
  const normalized = name.trim().toLocaleLowerCase("de");
  const normalizedVariety = variety?.trim().toLocaleLowerCase("de") ?? "";
  const libraryPlant = findPlantLibraryEntry(normalized);
  const isTomato = libraryPlant?.id === "tomate" || normalized.includes("tomate") || emoji === "🍅";

  if (isTomato) {
    const varietyMatch = varietyVariants.find(([keyword]) => normalizedVariety.includes(keyword) || normalized.includes(keyword));
    if (varietyMatch) {
      return varietyMatch[1];
    }
  }

  if (libraryPlant) {
    return libraryVariants[libraryPlant.id] ?? "sprout";
  }

  const keywordMatch = keywordVariants.find(([keyword]) => normalized.includes(keyword));
  if (keywordMatch) {
    return keywordMatch[1];
  }

  return emojiVariants[emoji] ?? "sprout";
}
