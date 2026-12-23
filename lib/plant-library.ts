export type MonthNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type MonthRange = {
  start: MonthNumber;
  end: MonthNumber;
};

export type CultivationGuide = {
  sowingIndoors?: MonthRange;
  sowingOutdoors?: MonthRange;
  planting?: MonthRange;
  harvest: MonthRange;
};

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
  cultivation: CultivationGuide;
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
    cultivation: {
      sowingIndoors: { start: 2, end: 4 },
      planting: { start: 5, end: 5 },
      harvest: { start: 7, end: 9 },
    },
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
    cultivation: {
      sowingIndoors: { start: 3, end: 5 },
      sowingOutdoors: { start: 5, end: 6 },
      planting: { start: 5, end: 6 },
      harvest: { start: 6, end: 9 },
    },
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
    cultivation: {
      sowingIndoors: { start: 4, end: 5 },
      sowingOutdoors: { start: 5, end: 6 },
      planting: { start: 5, end: 6 },
      harvest: { start: 7, end: 9 },
    },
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
    cultivation: {
      sowingIndoors: { start: 2, end: 4 },
      sowingOutdoors: { start: 3, end: 8 },
      planting: { start: 4, end: 8 },
      harvest: { start: 5, end: 10 },
    },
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
    cultivation: {
      sowingOutdoors: { start: 3, end: 8 },
      harvest: { start: 4, end: 10 },
    },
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
    cultivation: {
      sowingOutdoors: { start: 3, end: 6 },
      harvest: { start: 6, end: 10 },
    },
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
    cultivation: {
      sowingIndoors: { start: 4, end: 5 },
      sowingOutdoors: { start: 5, end: 5 },
      planting: { start: 5, end: 6 },
      harvest: { start: 8, end: 10 },
    },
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
    cultivation: {
      sowingIndoors: { start: 4, end: 5 },
      sowingOutdoors: { start: 5, end: 7 },
      planting: { start: 5, end: 6 },
      harvest: { start: 7, end: 9 },
    },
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
    cultivation: {
      planting: { start: 3, end: 5 },
      harvest: { start: 5, end: 7 },
    },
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
    cultivation: {
      sowingIndoors: { start: 2, end: 4 },
      sowingOutdoors: { start: 4, end: 5 },
      planting: { start: 5, end: 6 },
      harvest: { start: 6, end: 8 },
    },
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
    cultivation: {
      sowingIndoors: { start: 2, end: 4 },
      sowingOutdoors: { start: 3, end: 8 },
      planting: { start: 4, end: 8 },
      harvest: { start: 6, end: 11 },
    },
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
    cultivation: {
      sowingIndoors: { start: 2, end: 4 },
      sowingOutdoors: { start: 3, end: 8 },
      planting: { start: 4, end: 8 },
      harvest: { start: 5, end: 10 },
    },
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
