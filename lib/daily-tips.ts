export type DailyTipPlant = {
  name: string;
  status?: string | null;
};

export type DailyTipSeed = {
  name: string;
  category?: string | null;
  variety?: string | null;
};

export type DailyTip = {
  id: string;
  date: string;
  title: string;
  description: string;
  sourceName: string;
  sourceUrl: string;
  href: string;
  linkLabel: string;
  matchedName: string | null;
  isFallback: boolean;
};

export type DailyTipDefinition = Omit<DailyTip, "date" | "matchedName" | "isFallback"> & {
  keywords: string[];
  scope: "plant" | "seed" | "general";
};

export const dailyTipCatalog: DailyTipDefinition[] = [
  {
    id: "tomato-water",
    title: "Tomaten morgens und schonend gießen",
    description: "Gieße Tomaten möglichst am frühen Morgen, damit das Laub bis abends abtrocknen kann. Prüfe die Bodenfeuchte und vermeide Staunässe.",
    sourceName: "Gartenjournal.net",
    sourceUrl: "https://www.gartenjournal.net/tomaten-giessen",
    href: "/beete?ansicht=pflanzen",
    linkLabel: "Pflanzen ansehen",
    keywords: ["tomate", "tomaten"],
    scope: "plant",
  },
  {
    id: "basil-water",
    title: "Basilikum gleichmäßig gießen",
    description: "Basilikum braucht viel Wasser, verträgt aber keine Staunässe. Im Topf kann es an heißen Tagen tägliches Gießen brauchen; die Blätter bleiben dabei möglichst trocken.",
    sourceName: "Plantura",
    sourceUrl: "https://www.plantura.garden/kraeuter/basilikum/basilikum-pflegen",
    href: "/beete?ansicht=pflanzen",
    linkLabel: "Pflanzen ansehen",
    keywords: ["basilikum", "basil"],
    scope: "plant",
  },
  {
    id: "cucumber-water",
    title: "Gurken morgens um den Wurzelbereich wässern",
    description: "Gurken brauchen regelmäßig ausreichend Wasser. Gieße morgens um den Wurzelbereich und lasse die Blätter trocken.",
    sourceName: "Mein schöner Garten",
    sourceUrl: "https://www.mein-schoener-garten.de/gartenpraxis/nutzgaerten/gurken-waessern-35726",
    href: "/beete?ansicht=pflanzen",
    linkLabel: "Pflanzen ansehen",
    keywords: ["gurke", "gurken"],
    scope: "plant",
  },
  {
    id: "lettuce-sow",
    title: "Salat als Lichtkeimer aussäen",
    description: "Salat ist ein Lichtkeimer. Bedecke das Saatgut daher nur sehr dünn mit Sand, statt es tief einzusäen.",
    sourceName: "Mein schöner Garten",
    sourceUrl: "https://www.mein-schoener-garten.de/themen/pflanzen/gemuese/salat",
    href: "/samen",
    linkLabel: "Saatgut öffnen",
    keywords: ["salat", "kopfsalat", "pflücksalat", "blattsalat"],
    scope: "plant",
  },
  {
    id: "bean-sow",
    title: "Bohnen erst in warmen Boden säen",
    description: "Bohnen keimen erst bei Temperaturen über 12 °C. Säe sie daher erst, wenn der Boden warm genug ist.",
    sourceName: "Meine Ernte",
    sourceUrl: "https://www.meine-ernte.de/pflanzen-a-z/gemuese/buschbohne/",
    href: "/samen",
    linkLabel: "Saatgut öffnen",
    keywords: ["bohne", "bohnen", "buschbohne", "stangenbohne"],
    scope: "plant",
  },
  {
    id: "lavender-location",
    title: "Lavendel sonnig und durchlässig pflanzen",
    description: "Lavendel bevorzugt volle Sonne und einen durchlässigen Boden. Staunässe sollte vermieden werden.",
    sourceName: "Gartenjournal.net",
    sourceUrl: "https://www.gartenjournal.net/lavendel",
    href: "/beete?ansicht=pflanzen",
    linkLabel: "Pflanzen ansehen",
    keywords: ["lavendel"],
    scope: "plant",
  },
  {
    id: "seed-germination",
    title: "Saatgut vor der Aussaat auf Keimfähigkeit prüfen",
    description: "Mache eine kleine Keimprobe, um zu sehen, wie viele deiner Samen keimen. So kannst du die Aussaatmenge besser planen.",
    sourceName: "Gartenjournal.net",
    sourceUrl: "https://www.gartenjournal.net/saatgut-auf-keimfaehigkeit-pruefen",
    href: "/samen",
    linkLabel: "Saatgut öffnen",
    keywords: [],
    scope: "seed",
  },
  {
    id: "general-morning-water",
    title: "Gieße möglichst am frühen Morgen",
    description: "Morgens verdunstet weniger Wasser und das Laub kann abtrocknen. Gieße stattdessen nicht in der Mittagssonne.",
    sourceName: "Gartenjournal.net",
    sourceUrl: "https://www.gartenjournal.net/pflanzen-richtig-bewaessern",
    href: "/wetter",
    linkLabel: "Wetter prüfen",
    keywords: [],
    scope: "general",
  },
  {
    id: "general-soil-moisture",
    title: "Vor dem Gießen kurz die Bodenfeuchte prüfen",
    description: "Stecke den Finger etwa ein bis drei Zentimeter in die Erde. Fühlt sich der Boden trocken an, ist es Zeit zum Gießen; Staunässe vermeiden.",
    sourceName: "Gartenjournal.net",
    sourceUrl: "https://www.gartenjournal.net/pflanzen-richtig-bewaessern",
    href: "/wetter",
    linkLabel: "Wetter prüfen",
    keywords: [],
    scope: "general",
  },
];

function normalize(value: string) {
  return value
    .toLocaleLowerCase("de-DE")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss");
}

function findMatchingName(keywords: string[], names: string[]) {
  const normalizedNames = names.map((name) => ({ name, normalized: normalize(name) }));
  for (const keyword of keywords) {
    const normalizedKeyword = normalize(keyword);
    const match = normalizedNames.find((entry) => entry.normalized.includes(normalizedKeyword));
    if (match) {
      return match.name;
    }
  }
  return null;
}

function getMatch(
  definition: DailyTipDefinition,
  plantNames: string[],
  seedNames: string[],
  seeds: DailyTipSeed[],
) {
  if (definition.scope === "seed") {
    if (seeds.length === 0) {
      return null;
    }
    return definition.keywords.length === 0
      ? seeds[0]?.name ?? null
      : findMatchingName(definition.keywords, seedNames);
  }
  return findMatchingName(definition.keywords, [...plantNames, ...seedNames]);
}

export function getDailyTip({
  date,
  plants = [],
  seeds = [],
}: {
  date: Date;
  plants?: DailyTipPlant[];
  seeds?: DailyTipSeed[];
}): DailyTip {
  const dateKey = date.toISOString().slice(0, 10);
  const dayNumber = Math.floor(Date.parse(`${dateKey}T00:00:00.000Z`) / 86_400_000);
  const plantNames = plants.map((plant) => plant.name);
  const seedNames = seeds.flatMap((seed) => [seed.name, seed.category, seed.variety]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0));
  const matching: { definition: DailyTipDefinition; matchedName: string }[] = [];

  for (const definition of dailyTipCatalog) {
    if (definition.scope === "general") {
      continue;
    }
    const matchedName = getMatch(definition, plantNames, seedNames, seeds);
    if (matchedName) {
      matching.push({ definition, matchedName });
    }
  }

  let definition: DailyTipDefinition | undefined;
  let matchedName: string | null = null;
  let isFallback = false;

  if (matching.length > 0) {
    const index = ((dayNumber % matching.length) + matching.length) % matching.length;
    const selected = matching[index];
    definition = selected?.definition;
    matchedName = selected?.matchedName ?? null;
  } else {
    const generalTips = dailyTipCatalog.filter((tip) => tip.scope === "general");
    const index = ((dayNumber % generalTips.length) + generalTips.length) % generalTips.length;
    definition = generalTips[index];
    matchedName = plantNames[0] ?? seeds[0]?.name ?? null;
    isFallback = true;
  }

  if (!definition) {
    throw new Error("Keine Tages-Tipps verfügbar.");
  }

  return {
    id: definition.id,
    date: dateKey,
    title: definition.title,
    description: definition.description,
    sourceName: definition.sourceName,
    sourceUrl: definition.sourceUrl,
    href: definition.href,
    linkLabel: definition.linkLabel,
    matchedName,
    isFallback,
  };
}
