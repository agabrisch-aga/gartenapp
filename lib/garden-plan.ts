import { z } from "zod";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Datum muss im Format JJJJ-MM-TT sein.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Datum muss ein reales Kalenderdatum sein.");
const optionalDateSchema = dateSchema.optional().nullable();
const optionalTextSchema = z.string().trim().max(100, "Text ist zu lang.").optional().nullable();
const categorySchema = z.string().trim().min(1, "Kategorie darf nicht leer sein.").max(100, "Kategorie ist zu lang.").optional().nullable();
const varietySchema = z.string().trim().max(100, "Sorte ist zu lang.").optional().nullable();

function nameSchema(label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} ist erforderlich.`)
    .max(100, `${label} ist zu lang.`);
}

export const gardenPlanPlantSchema = z
  .object({
    name: nameSchema("Pflanzenname"),
    emoji: z.string().trim().min(1, "Emoji ist erforderlich.").max(8, "Emoji ist zu lang.").default("🌱"),
    planted: dateSchema,
    bedUntil: optionalDateSchema,
    harvestStart: optionalDateSchema,
    harvestEnd: optionalDateSchema,
    waterNeeds: z.enum(["niedrig", "mittel", "hoch"]).default("mittel"),
    status: z.enum(["geplant", "gepflanzt", "wachsend", "erntereif"]).default("gepflanzt"),
    sunNeed: optionalTextSchema,
    height: optionalTextSchema,
    spacing: optionalTextSchema,
    companion: optionalTextSchema,
    category: categorySchema,
    variety: varietySchema,
  })
  .refine(
    (plant) =>
      !plant.harvestStart || !plant.harvestEnd || plant.harvestEnd >= plant.harvestStart,
    {
      message: "Ernteende muss nach dem Erntebeginn liegen.",
      path: ["harvestEnd"],
    },
  )
  .refine(
    (plant) => !plant.bedUntil || plant.bedUntil >= plant.planted,
    {
      message: "„Beet belegt bis“ darf nicht vor dem Pflanzdatum liegen.",
      path: ["bedUntil"],
    },
  );

const gardenPlanBedSchema = z.object({
  name: nameSchema("Beetname"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Farbe muss ein Hex-Wert sein.")
    .default("#059669"),
  plants: z.array(gardenPlanPlantSchema).max(500, "Ein Beet darf höchstens 500 Pflanzen haben.").default([]),
});

export const gardenPlanReminderSchema = z.object({
  title: nameSchema("Titel"),
  date: dateSchema,
  type: z.enum(["giessen", "duengen", "ernte", "pflege", "samen"]),
  priority: z.enum(["niedrig", "normal", "hoch"]).default("normal"),
});

export const gardenPlanSeedSchema = z.object({
  name: nameSchema("Saatgutname"),
  category: categorySchema,
  variety: varietySchema,
  quantity: z.coerce.number().int().min(0).max(100000).default(1),
  expiry: optionalDateSchema,
  location: optionalTextSchema,
});

export const gardenPlanSchema = z
  .object({
    version: z.literal(1),
    year: z.number().int().min(2000).max(2100).optional(),
    beds: z.array(gardenPlanBedSchema).max(100, "Ein Plan darf höchstens 100 Beete haben.").default([]),
    reminders: z
      .array(gardenPlanReminderSchema)
      .max(1000, "Ein Plan darf höchstens 1000 Erinnerungen haben.")
      .default([]),
    seeds: z
      .array(gardenPlanSeedSchema)
      .max(500, "Ein Plan darf höchstens 500 Saatgut-Einträge haben.")
      .default([]),
  })
  .refine((plan) => plan.beds.length + plan.reminders.length + plan.seeds.length > 0, {
    message: "Der Gartenplan enthält keine importierbaren Einträge.",
  });

export type GardenPlan = z.infer<typeof gardenPlanSchema>;

export type GardenPlanCounts = {
  beds: number;
  plants: number;
  reminders: number;
  seeds: number;
};

export type ExistingGardenData = {
  beds: Array<{
    id: string;
    name: string;
    plants: Array<{ name: string; planted: string; category?: string | null; variety?: string | null }>;
  }>;
  reminders: Array<{ title: string; date: string; type: string }>;
  seeds: Array<{ name: string; expiry: string | null; location: string | null; category?: string | null; variety?: string | null }>;
};

export type GardenPlanItemKind = "bed" | "plant" | "reminder" | "seed";
export type GardenPlanDuplicate = "existing" | "file" | null;

export type GardenPlanPreviewItem = {
  key: string;
  kind: GardenPlanItemKind;
  label: string;
  detail: string;
  parentKey: string | null;
  duplicate: GardenPlanDuplicate;
};

export type ResolvedGardenPlanItem = GardenPlanPreviewItem & {
  bedIndex: number;
  itemIndex: number;
  groupKey: string;
  existingBedId: string | null;
};

export type GardenPlanPreview = {
  items: GardenPlanPreviewItem[];
  counts: GardenPlanCounts;
  duplicates: number;
};

export type ResolvedGardenPlan = {
  items: ResolvedGardenPlanItem[];
  counts: GardenPlanCounts;
  duplicates: number;
};

export type GardenPlanPreviewResponse = {
  plan: GardenPlan;
  preview: GardenPlanPreview;
};

export type GardenPlanImportResult = {
  inserted: GardenPlanCounts;
  reusedBeds: number;
  skippedDuplicates: number;
};

export function normalizeGardenPlanText(value: string | null | undefined) {
  return (value ?? "").trim().normalize("NFKC").toLocaleLowerCase("de-DE");
}

function plantIdentity(name: string, planted: string, category?: string | null, variety?: string | null) {
  return `${normalizeGardenPlanText(name)}|${planted}|${normalizeGardenPlanText(category)}|${normalizeGardenPlanText(variety)}`;
}

function reminderIdentity(title: string, date: string, type: string) {
  return `${normalizeGardenPlanText(title)}|${date}|${type}`;
}

function seedIdentity(name: string, expiry: string | null | undefined, location: string | null | undefined, category?: string | null, variety?: string | null) {
  return `${normalizeGardenPlanText(name)}|${expiry ?? ""}|${normalizeGardenPlanText(location)}|${normalizeGardenPlanText(category)}|${normalizeGardenPlanText(variety)}`;
}

function getPlanCounts(plan: GardenPlan): GardenPlanCounts {
  return {
    beds: plan.beds.length,
    plants: plan.beds.reduce((total, bed) => total + bed.plants.length, 0),
    reminders: plan.reminders.length,
    seeds: plan.seeds.length,
  };
}

export function resolveGardenPlan(
  plan: GardenPlan,
  existing: ExistingGardenData,
): ResolvedGardenPlan {
  const items: ResolvedGardenPlanItem[] = [];
  const existingBeds = new Map<string, ExistingGardenData["beds"][number]>();
  const canonicalBeds = new Map<string, ResolvedGardenPlanItem>();
  const existingPlantsByGroup = new Map<string, Set<string>>();
  const filePlantsByGroup = new Map<string, Set<string>>();

  for (const bed of existing.beds) {
    const key = normalizeGardenPlanText(bed.name);
    if (!existingBeds.has(key)) {
      existingBeds.set(key, bed);
    }
  }

  const existingReminders = new Set(
    existing.reminders.map((reminder) =>
      reminderIdentity(reminder.title, reminder.date, reminder.type),
    ),
  );
  const fileReminders = new Set<string>();
  const existingSeeds = new Set(
    existing.seeds.map((seed) => seedIdentity(seed.name, seed.expiry, seed.location, seed.category, seed.variety)),
  );
  const fileSeeds = new Set<string>();

  function addPlants(
    bed: GardenPlan["beds"][number],
    bedIndex: number,
    canonicalBed: ResolvedGardenPlanItem,
  ) {
    const existingPlants = existingPlantsByGroup.get(canonicalBed.groupKey) ?? new Set<string>();
    const filePlants = filePlantsByGroup.get(canonicalBed.groupKey) ?? new Set<string>();

    bed.plants.forEach((plant, plantIndex) => {
      const identity = plantIdentity(plant.name, plant.planted, plant.category, plant.variety);
      const duplicate = existingPlants.has(identity)
        ? "existing"
        : filePlants.has(identity)
          ? "file"
          : null;
      filePlants.add(identity);
      items.push({
        key: `plant:${bedIndex}:${plantIndex}`,
        kind: "plant",
        label: plant.name,
        detail: `${bed.name} · gepflanzt am ${plant.planted}`,
        parentKey: canonicalBed.key,
        duplicate,
        bedIndex,
        itemIndex: plantIndex,
        groupKey: canonicalBed.groupKey,
        existingBedId: canonicalBed.existingBedId,
      });
    });
  }

  plan.beds.forEach((bed, bedIndex) => {
    const normalizedName = normalizeGardenPlanText(bed.name);
    const canonicalBed = canonicalBeds.get(normalizedName);
    const existingBed = existingBeds.get(normalizedName);

    if (canonicalBed) {
      items.push({
        key: `bed:${bedIndex}`,
        kind: "bed",
        label: bed.name,
        detail: "Duplikat in der Datei – mit dem ersten Beet zusammengeführt.",
        parentKey: null,
        duplicate: "file",
        bedIndex,
        itemIndex: bedIndex,
        groupKey: canonicalBed.groupKey,
        existingBedId: canonicalBed.existingBedId,
      });
      addPlants(bed, bedIndex, canonicalBed);
      return;
    }

    const groupKey = existingBed ? `existing:${existingBed.id}` : `new:${bedIndex}`;
    const bedItem: ResolvedGardenPlanItem = {
      key: `bed:${bedIndex}`,
      kind: "bed",
      label: bed.name,
      detail: existingBed
        ? "Bereits vorhanden – neue Pflanzen werden in diesem Beet ergänzt."
        : `${bed.plants.length} ${bed.plants.length === 1 ? "Pflanze" : "Pflanzen"}`,
      parentKey: null,
      duplicate: existingBed ? "existing" : null,
      bedIndex,
      itemIndex: bedIndex,
      groupKey,
      existingBedId: existingBed?.id ?? null,
    };
    items.push(bedItem);
    canonicalBeds.set(normalizedName, bedItem);
    existingPlantsByGroup.set(
      groupKey,
      new Set((existingBed?.plants ?? []).map((plant) => plantIdentity(plant.name, plant.planted, plant.category, plant.variety))),
    );
    filePlantsByGroup.set(groupKey, new Set());
    addPlants(bed, bedIndex, bedItem);
  });

  plan.reminders.forEach((reminder, index) => {
    const identity = reminderIdentity(reminder.title, reminder.date, reminder.type);
    const duplicate = existingReminders.has(identity)
      ? "existing"
      : fileReminders.has(identity)
        ? "file"
        : null;
    fileReminders.add(identity);
    items.push({
      key: `reminder:${index}`,
      kind: "reminder",
      label: reminder.title,
      detail: `${reminder.date} · ${reminder.type}`,
      parentKey: null,
      duplicate,
      bedIndex: -1,
      itemIndex: index,
      groupKey: `reminder:${index}`,
      existingBedId: null,
    });
  });

  plan.seeds.forEach((seed, index) => {
    const identity = seedIdentity(seed.name, seed.expiry, seed.location, seed.category, seed.variety);
    const duplicate = existingSeeds.has(identity)
      ? "existing"
      : fileSeeds.has(identity)
        ? "file"
        : null;
    fileSeeds.add(identity);
    items.push({
      key: `seed:${index}`,
      kind: "seed",
      label: seed.name,
      detail: `${seed.quantity} Stück${seed.location ? ` · ${seed.location}` : ""}`,
      parentKey: null,
      duplicate,
      bedIndex: -1,
      itemIndex: index,
      groupKey: `seed:${index}`,
      existingBedId: null,
    });
  });

  return {
    items,
    counts: getPlanCounts(plan),
    duplicates: items.filter((item) => item.duplicate !== null).length,
  };
}

export function createGardenPlanPreview(
  plan: GardenPlan,
  existing: ExistingGardenData,
): GardenPlanPreview {
  const resolved = resolveGardenPlan(plan, existing);
  return {
    counts: resolved.counts,
    duplicates: resolved.duplicates,
    items: resolved.items.map((item) => ({
      key: item.key,
      kind: item.kind,
      label: item.label,
      detail: item.detail,
      parentKey: item.parentKey,
      duplicate: item.duplicate,
    })),
  };
}

export function getDefaultSelectedKeys(items: GardenPlanPreviewItem[]) {
  return new Set(
    items
      .filter((item) =>
        item.kind === "bed" ? item.duplicate !== "file" : item.duplicate === null,
      )
      .map((item) => item.key),
  );
}

export function getSelectedGardenPlanItems<T extends GardenPlanPreviewItem>(
  items: T[],
  selected: Set<string>,
) {
  return items.filter((item) => {
    if (!selected.has(item.key) || item.duplicate === "file") {
      return false;
    }
    if (item.kind === "bed") {
      return item.duplicate === null;
    }
    if (item.duplicate === "existing") {
      return false;
    }
    if (item.kind === "plant" && item.parentKey && !selected.has(item.parentKey)) {
      return false;
    }
    return true;
  });
}
