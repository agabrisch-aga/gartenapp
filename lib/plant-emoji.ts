import { findPlantLibraryEntry } from "./plant-library";

export const PLANT_EMOJI_OPTIONS = [
  { emoji: "🌱", label: "Pflanze", keywords: [] },
  { emoji: "🍅", label: "Tomate", keywords: ["tomate", "tomaten", "cocktailtomate"] },
  { emoji: "🥕", label: "Karotte", keywords: ["karotte", "karotten", "möhre", "möhren"] },
  { emoji: "🥬", label: "Salat", keywords: ["salat", "spinat", "mangold", "rucola", "kohlrabi"] },
  { emoji: "🥦", label: "Brokkoli", keywords: ["brokkoli", "blumenkohl"] },
  { emoji: "🥒", label: "Gurke", keywords: ["gurke", "gurken", "zucchini"] },
  { emoji: "🫑", label: "Paprika", keywords: ["paprika", "chili", "peperoni"] },
  { emoji: "🌽", label: "Mais", keywords: ["mais", "corn"] },
  { emoji: "🫛", label: "Bohne", keywords: ["bohne", "bohnen"] },
  { emoji: "🎃", label: "Kürbis", keywords: ["kürbis", "pumpkin"] },
  { emoji: "🥔", label: "Kartoffel", keywords: ["kartoffel", "kartoffeln"] },
  { emoji: "🧅", label: "Zwiebel", keywords: ["zwiebel", "zwiebeln", "lauch"] },
  { emoji: "🧄", label: "Knoblauch", keywords: ["knoblauch"] },
  { emoji: "🍓", label: "Erdbeere", keywords: ["erdbeere", "erdbeeren"] },
  { emoji: "🍎", label: "Apfel", keywords: ["apfel", "äpfel"] },
  { emoji: "🍐", label: "Birne", keywords: ["birne", "birnen"] },
  { emoji: "🍒", label: "Kirsche", keywords: ["kirsche", "kirschen"] },
  { emoji: "🍇", label: "Traube", keywords: ["traube", "trauben", "wein"] },
  { emoji: "🌿", label: "Kraut", keywords: ["basilikum", "petersilie", "schnittlauch", "minze", "thymian", "rosmarin", "kraut", "kräuter"] },
  { emoji: "💜", label: "Lavendel", keywords: ["lavendel"] },
] as const;

export function suggestPlantEmoji(name: string) {
  const normalized = name.trim().toLocaleLowerCase("de");
  if (!normalized) {
    return "🌱";
  }
  const libraryPlant = findPlantLibraryEntry(normalized);
  if (libraryPlant) {
    return libraryPlant.emoji;
  }
  const match = PLANT_EMOJI_OPTIONS.find((option) => option.keywords.some((keyword) => normalized.includes(keyword)));
  return match?.emoji ?? "🌱";
}

export function getPlantEmoji(plant: { name: string; emoji: string }) {
  return plant.emoji === "🌱" ? suggestPlantEmoji(plant.name) : plant.emoji;
}
