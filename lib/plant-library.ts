export type LibraryPlant = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  sunNeed: "sonnig" | "halbschattig" | "schattig";
  waterNeeds: "hoch" | "mittel" | "niedrig";
  spacing: string;
  companion: string;
  frostSensitive?: boolean;
  soilTypes?: string[];
};

export const plantLibrary: LibraryPlant[] = [
  {
    id: "tomate",
    name: "Tomate",
    emoji: "🍅",
    description: "Liebt Sonne und gleichmäßige Feuchtigkeit.",
    sunNeed: "sonnig",
    waterNeeds: "mittel",
    spacing: "40 cm",
    companion: "Basilikum",
    frostSensitive: true,
    soilTypes: ["lehmig", "humos"],
  },
  {
    id: "basilikum",
    name: "Basilikum",
    emoji: "🌿",
    description: "Kräftig und aromatisch; mag warme Standorte.",
    sunNeed: "sonnig",
    waterNeeds: "mittel",
    spacing: "20 cm",
    companion: "Tomate",
    frostSensitive: true,
  },
  {
    id: "gurke",
    name: "Gurke",
    emoji: "🥒",
    description: "Braucht viel Wasser und einen sonnigen Platz.",
    sunNeed: "sonnig",
    waterNeeds: "hoch",
    spacing: "50 cm",
    companion: "Bohne",
    frostSensitive: true,
  },
  {
    id: "salat",
    name: "Salat",
    emoji: "🥬",
    description: "Wächst auch im Halbschatten und bleibt zart.",
    sunNeed: "halbschattig",
    waterNeeds: "mittel",
    spacing: "25 cm",
    companion: "Radieschen",
  },
  {
    id: "radieschen",
    name: "Radieschen",
    emoji: "🌱",
    description: "Schnellwüchsig und ideal zwischen anderen Reihen.",
    sunNeed: "sonnig",
    waterNeeds: "mittel",
    spacing: "10 cm",
    companion: "Salat",
  },
  {
    id: "karotte",
    name: "Karotte",
    emoji: "🥕",
    description: "Braucht lockeren Boden und gleichmäßige Feuchte.",
    sunNeed: "sonnig",
    waterNeeds: "niedrig",
    spacing: "15 cm",
    companion: "Zwiebel",
    soilTypes: ["sandig", "lehmig", "locker"],
  },
  {
    id: "kuerbis",
    name: "Kürbis",
    emoji: "🎃",
    description: "Braucht viel Platz, Sonne und regelmäßige Wassergaben.",
    sunNeed: "sonnig",
    waterNeeds: "hoch",
    spacing: "100 cm",
    companion: "Tomate",
    frostSensitive: true,
  },
  {
    id: "bohne",
    name: "Bohne",
    emoji: "🫛",
    description: "Klettert gern und verbessert den Boden mit Stickstoff.",
    sunNeed: "sonnig",
    waterNeeds: "mittel",
    spacing: "30 cm",
    companion: "Kartoffel",
    frostSensitive: true,
  },
  {
    id: "erdbeere",
    name: "Erdbeere",
    emoji: "🍓",
    description: "Mag sonnige, nicht zu nasse Beete.",
    sunNeed: "sonnig",
    waterNeeds: "mittel",
    spacing: "30 cm",
    companion: "Lavendel",
  },
  {
    id: "lavendel",
    name: "Lavendel",
    emoji: "💜",
    description: "Liebt trockene, sonnige Standorte und wenig Wasser.",
    sunNeed: "sonnig",
    waterNeeds: "niedrig",
    spacing: "40 cm",
    companion: "Erdbeere",
    soilTypes: ["sandig", "kalkhaltig"],
  },
  {
    id: "petersilie",
    name: "Petersilie",
    emoji: "🌿",
    description: "Robust und auch im Halbschatten verwendbar.",
    sunNeed: "halbschattig",
    waterNeeds: "mittel",
    spacing: "20 cm",
    companion: "Tomate",
  },
  {
    id: "kohlrabi",
    name: "Kohlrabi",
    emoji: "🥬",
    description: "Wächst schnell und mag gleichmäßige Feuchtigkeit.",
    sunNeed: "halbschattig",
    waterNeeds: "mittel",
    spacing: "25 cm",
    companion: "Salat",
  },
];

export function findPlantLibraryEntry(name: string): LibraryPlant | undefined {
  const normalized = name.trim().toLocaleLowerCase("de");
  if (!normalized) {
    return undefined;
  }
  return plantLibrary.find((plant) => plant.name.toLocaleLowerCase("de") === normalized)
    ?? plantLibrary.find((plant) => {
      const candidate = plant.name.toLocaleLowerCase("de");
      return normalized.length >= 4 && candidate.length >= 4 && (normalized.includes(candidate) || candidate.includes(normalized));
    });
}

export function filterPlantLibrary(query: string): LibraryPlant[] {
  const normalized = query.trim().toLowerCase();

  if (!normalized) {
    return plantLibrary;
  }

  return plantLibrary.filter((plant) =>
    [plant.name, plant.description, plant.companion, plant.sunNeed, plant.waterNeeds].some(
      (value) => value.toLowerCase().includes(normalized),
    ),
  );
}
