import { z } from "zod";
import {
  BED_GRID_COLUMNS,
  readBedLayout,
  rectanglesOverlap,
  type BedLayout,
} from "./bed-layout";
import {
  gardenPlanPlantSchema,
  gardenPlanReminderSchema,
  gardenPlanSeedSchema,
  normalizeGardenPlanText,
} from "./garden-plan";
import {
  bedInputSchema,
  gardenBackupSettingsSchema,
  gardenLocationSchema,
  getGardenLayoutRowsError,
  gardenObjectSchema,
  journalTagsSchema,
  pathInputSchema,
} from "./validations";
import { GRID_CELL_SIZE_CM } from "./garden-grid";
import { convertLegacyGardenLayouts } from "./grid-conversion";
import { PLANT_LOCATION_TYPES } from "./plant-locations";
import { JOURNAL_ENTRY_TYPES, normalizeJournalTags } from "./journal-entries";
import { isLayoutInside, type GardenContainerElement } from "./garden-containers";
import { getGardenObjectLabel } from "./garden-objects";

const backupDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Datum muss im Format JJJJ-MM-TT sein.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Datum muss ein reales Kalenderdatum sein.");

const backupGardenSchema = z.intersection(
  z.intersection(gardenBackupSettingsSchema, gardenLocationSchema),
  z.object({ name: z.string().trim().min(1).max(100) }),
);

const backupPlantSchema = gardenPlanPlantSchema.extend({
  seed: z.number().int().nonnegative().optional().nullable(),
  locationType: z.enum(PLANT_LOCATION_TYPES).default("beet"),
});

const backupBedSchema = z.intersection(
  bedInputSchema,
  z.object({ plants: z.array(backupPlantSchema).max(500).default([]) }),
);

const backupReminderSchema = gardenPlanReminderSchema.extend({
  done: z.boolean().default(false),
});

const backupContainerRefSchema = z.union([
  z.object({ bed: z.number().int().nonnegative() }),
  z.object({ object: z.number().int().nonnegative() }),
]);

const backupGardenObjectSchema = z.intersection(
  gardenObjectSchema,
  z.object({ container: backupContainerRefSchema.optional().nullable() }),
);

const plantRefSchema = z.union([
  z.object({
    bed: z.number().int().nonnegative(),
    plant: z.number().int().nonnegative(),
  }),
  z.object({
    unbedded: z.number().int().nonnegative(),
  }),
]);

const backupJournalSchema = z.object({
  plant: plantRefSchema.nullable(),
  seed: z.number().int().nonnegative().optional().nullable(),
  date: backupDateSchema.optional().nullable(),
  title: z.string().trim().min(1).max(200).optional().nullable(),
  content: z.string().trim().min(1).max(10000),
  mood: z.string().trim().max(50).nullable(),
  entryType: z.enum(JOURNAL_ENTRY_TYPES).default("notiz"),
  tags: journalTagsSchema.default([]),
});

const backupHarvestSchema = z.object({
  plant: plantRefSchema,
  date: backupDateSchema,
  quantity: z.number().finite().nonnegative().max(1000000),
  notes: z.string().trim().max(1000).nullable(),
});

const backupPhotoMetadataSchema = z.object({
  plant: plantRefSchema.nullable(),
  date: backupDateSchema,
  note: z.string().trim().max(500).nullable(),
  createdAt: z.string().datetime(),
});

export const gardenBackupSchema = z.object({
  format: z.literal("gartenapp-backup"),
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  garden: backupGardenSchema,
  beds: z.array(backupBedSchema).max(100),
  unbeddedPlants: z.array(backupPlantSchema).max(500).default([]),
  paths: z.array(z.union([pathInputSchema, backupGardenObjectSchema])).max(200),
  reminders: z.array(backupReminderSchema).max(1000),
  journalEntries: z.array(backupJournalSchema).max(5000),
  harvestEntries: z.array(backupHarvestSchema).max(5000),
  seeds: z.array(gardenPlanSeedSchema).max(500),
  photos: z.array(backupPhotoMetadataSchema).max(5000),
}).superRefine((backup, context) => {
  for (const [kind, items] of [["beds", backup.beds], ["paths", backup.paths]] as const) {
    const names = new Map<string, number>();
    items.forEach((item, index) => {
      const normalized = normalizeGardenPlanText(item.name);
      if (names.has(normalized)) {
        context.addIssue({
          code: "custom",
          message: "Namen müssen innerhalb des Backups eindeutig sein.",
          path: [kind, index, "name"],
        });
      } else {
        names.set(normalized, index);
      }
    });
  }

  const checkRef = (ref: z.infer<typeof plantRefSchema> | null, path: Array<string | number>) => {
    if (ref === null) {
      return;
    }
    const valid = "unbedded" in ref
      ? Boolean(backup.unbeddedPlants[ref.unbedded])
      : Boolean(backup.beds[ref.bed]?.plants[ref.plant]);
    if (!valid) {
      context.addIssue({
        code: "custom",
        message: "Die Pflanzenreferenz ist ungültig.",
        path,
      });
    }
  };
  backup.journalEntries.forEach((entry, index) => {
    checkRef(entry.plant, ["journalEntries", index, "plant"]);
    if (entry.seed !== null && entry.seed !== undefined && !backup.seeds[entry.seed]) {
      context.addIssue({
        code: "custom",
        message: "Die Saatgut-Referenz ist ungültig.",
        path: ["journalEntries", index, "seed"],
      });
    }
  });
  backup.paths.forEach((path, index) => {
    if (!("objectType" in path) || !path.container) {
      return;
    }
    const container = path.container;
    let valid = false;
    if ("bed" in container) {
      valid = Boolean(backup.beds[container.bed]);
    } else {
      const parent = backup.paths[container.object];
      valid = Boolean(parent && "objectType" in parent && parent.objectType === "greenhouse");
    }
    if (!valid) {
      context.addIssue({
        code: "custom",
        message: "Die Behälter-Referenz ist ungültig.",
        path: ["paths", index, "container"],
      });
    }
  });
  backup.harvestEntries.forEach((entry, index) => checkRef(entry.plant, ["harvestEntries", index, "plant"]));
  backup.photos.forEach((entry, index) => checkRef(entry.plant, ["photos", index, "plant"]));
  backup.beds.forEach((bed, bedIndex) => {
    bed.plants.forEach((plant, plantIndex) => {
      if (plant.locationType !== "beet") {
        context.addIssue({
          code: "custom",
          message: "Nur Beet-Pflanzen können in einer Beetliste gespeichert werden.",
          path: ["beds", bedIndex, "plants", plantIndex, "locationType"],
        });
      }
      if (plant.seed !== null && plant.seed !== undefined && !backup.seeds[plant.seed]) {
        context.addIssue({
          code: "custom",
          message: "Die Saatgut-Referenz ist ungültig.",
          path: ["beds", bedIndex, "plants", plantIndex, "seed"],
        });
      }
    });
  });
  backup.unbeddedPlants.forEach((plant, plantIndex) => {
    if (plant.locationType === "beet") {
      context.addIssue({
        code: "custom",
        message: "Beet-Pflanzen müssen einer Beetliste zugeordnet werden.",
        path: ["unbeddedPlants", plantIndex, "locationType"],
      });
    }
    if (plant.seed !== null && plant.seed !== undefined && !backup.seeds[plant.seed]) {
      context.addIssue({
        code: "custom",
        message: "Die Saatgut-Referenz ist ungültig.",
        path: ["unbeddedPlants", plantIndex, "seed"],
      });
    }
  });
});

export type GardenBackup = z.infer<typeof gardenBackupSchema>;

export function normalizeGardenBackup(backup: GardenBackup): GardenBackup {
  if (backup.garden.gridColumns !== undefined && backup.garden.gridRows !== undefined) {
    return backup;
  }
  const converted = convertLegacyGardenLayouts(backup.beds, backup.paths, backup.garden);
  return gardenBackupSchema.parse({
    ...backup,
    garden: {
      ...backup.garden,
      gridCellSizeCm: GRID_CELL_SIZE_CM,
      gridColumns: converted.gridColumns,
      gridRows: converted.gridRows,
    },
    beds: converted.beds,
    paths: converted.paths,
  });
}

export type BackupPlantRef = z.infer<typeof plantRefSchema>;

export type BackupCounts = {
  beds: number;
  paths: number;
  plants: number;
  reminders: number;
  journalEntries: number;
  harvestEntries: number;
  seeds: number;
  photos: number;
};

export type BackupLayoutElement = GardenContainerElement & {
  name: string;
  containerName?: string | null;
};

export type ExistingBackupData = {
  garden: {
    gridCellSizeCm: number | null;
    gridColumns?: number;
    gridRows?: number;
    gardenWidthM: number | null;
    gardenLengthM: number | null;
    locationLabel: string | null;
    locationLat: number | null;
    locationLon: number | null;
    rainwaterRoofAreaM2?: number | null;
    rainwaterTankCapacityLiters?: number | null;
    rainwaterRunoffCoefficient?: number | null;
  };
  beds: Array<{
    id: string;
    name: string;
    plants: Array<{ id: string; name: string; planted: string; category?: string | null; variety?: string | null }>;
  }>;
  unbeddedPlants: Array<{
    id: string;
    name: string;
    planted: string;
    category?: string | null;
    variety?: string | null;
    locationType: string;
  }>;
  paths: Array<{ id: string; name: string }>;
  reminders: Array<{ title: string; date: string; type: string }>;
  journalEntries: Array<{
    date: string | null;
    title: string | null;
    content: string;
    plantKey: string | null;
    seedKey?: string | null;
    entryType?: string | null;
    tags?: string[];
  }>;
  harvestEntries: Array<{ date: string; quantity: number; notes: string | null; plantKey: string | null }>;
  seeds: Array<{ name: string; expiry: string | null; location: string | null; category?: string | null; variety?: string | null }>;
  layouts: BedLayout[];
  layoutElements?: Array<{ layout: BedLayout; element: BackupLayoutElement }>;
};

export type BackupPreview = {
  insert: BackupCounts;
  duplicates: BackupCounts;
  collisions: string[];
  ambiguousNames: string[];
  photosSkipped: number;
  settingsChanged: boolean;
};

function emptyCounts(): BackupCounts {
  return { beds: 0, paths: 0, plants: 0, reminders: 0, journalEntries: 0, harvestEntries: 0, seeds: 0, photos: 0 };
}

export function createPlantKey(bedName: string, plantName: string, planted: string, category: string | null = null, variety: string | null = null) {
  return JSON.stringify([normalizeGardenPlanText(bedName), normalizeGardenPlanText(plantName), planted, normalizeGardenPlanText(category), normalizeGardenPlanText(variety)]);
}

export function createReminderKey(title: string, date: string, type: string) {
  return JSON.stringify([normalizeGardenPlanText(title), date, type]);
}

export function createSeedKey(name: string, expiry: string | null, location: string | null, category: string | null = null, variety: string | null = null) {
  return JSON.stringify([normalizeGardenPlanText(name), expiry ?? "", normalizeGardenPlanText(location), normalizeGardenPlanText(category), normalizeGardenPlanText(variety)]);
}

export function createJournalKey(
  date: string | null,
  title: string | null,
  plantKey: string | null,
  content: string,
  seedKey: string | null = null,
  entryType = "notiz",
  tags: readonly string[] = [],
) {
  const normalizedTags = normalizeJournalTags(tags).map((tag) => normalizeGardenPlanText(tag)).sort();
  return JSON.stringify([
    date ?? "",
    normalizeGardenPlanText(title),
    plantKey ?? "",
    normalizeGardenPlanText(content),
    seedKey ?? "",
    entryType,
    normalizedTags,
  ]);
}

export function createHarvestKey(date: string, plantKey: string | null, quantity: number, notes: string | null) {
  return JSON.stringify([date, plantKey ?? "", quantity, normalizeGardenPlanText(notes)]);
}

export function getBackupPlantKey(backup: GardenBackup, ref: BackupPlantRef | null) {
  if (ref === null) {
    return null;
  }
  if ("unbedded" in ref) {
    const plant = backup.unbeddedPlants[ref.unbedded];
    if (!plant) {
      throw new Error("Ungültige Pflanzenreferenz im Backup.");
    }
    return createPlantKey(plant.locationType, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
  }
  const bed = backup.beds[ref.bed];
  const plant = bed?.plants[ref.plant];
  if (!bed || !plant) {
    throw new Error("Ungültige Pflanzenreferenz im Backup.");
  }
  return createPlantKey(bed.name, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
}

export function getBackupPlantRefKey(ref: BackupPlantRef) {
  return "unbedded" in ref ? `unbedded:${ref.unbedded}` : `${ref.bed}:${ref.plant}`;
}

export function getBackupSeedKey(backup: GardenBackup, ref: number | null | undefined) {
  if (ref === null || ref === undefined) {
    return null;
  }
  const seed = backup.seeds[ref];
  if (!seed) {
    throw new Error("Ungültige Saatgut-Referenz im Backup.");
  }
  return createSeedKey(seed.name, seed.expiry ?? null, seed.location ?? null, seed.category ?? null, seed.variety ?? null);
}

function isBackupContainerRelationship(
  child: BackupLayoutElement | undefined,
  parent: BackupLayoutElement | undefined,
) {
  return Boolean(
    child?.objectType === "plant_sack"
    && child.containerName
    && parent
    && child.containerName === parent.name
    && (parent.elementType === "bed" || parent.objectType === "greenhouse"),
  );
}

export function createBackupPreview(
  backup: GardenBackup,
  existing: ExistingBackupData,
  targetGridRows: number,
  targetGridColumns = BED_GRID_COLUMNS,
): BackupPreview {
  backup = normalizeGardenBackup(backup);
  const insert = emptyCounts();
  const duplicates = emptyCounts();
  const collisions = new Set<string>();
  const ambiguousNames = new Set<string>();
  const occupied: Array<{ layout: BedLayout; element?: BackupLayoutElement }> = [
    ...(existing.layoutElements ?? existing.layouts.map((layout) => ({ layout }))),
  ];
  const existingBeds = new Map<string, ExistingBackupData["beds"]>();
  const existingPaths = new Map<string, ExistingBackupData["paths"]>();
  for (const bed of existing.beds) {
    const key = normalizeGardenPlanText(bed.name);
    existingBeds.set(key, [...(existingBeds.get(key) ?? []), bed]);
  }
  for (const path of existing.paths) {
    const key = normalizeGardenPlanText(path.name);
    existingPaths.set(key, [...(existingPaths.get(key) ?? []), path]);
  }

  const checkLayout = (item: Parameters<typeof readBedLayout>[0], label: string, element?: BackupLayoutElement) => {
    const layout = readBedLayout(item);
    if (!layout) {
      return;
    }
    const rowsError = getGardenLayoutRowsError(layout, targetGridRows, targetGridColumns);
    if (rowsError) {
      collisions.add(`${label}: ${rowsError}`);
      return;
    }
    const conflict = occupied.some((other) => {
      const currentIsChild = isBackupContainerRelationship(element, other.element);
      const otherIsChild = isBackupContainerRelationship(other.element, element);
      if (currentIsChild && !isLayoutInside(layout, other.layout)) {
        return true;
      }
      if (otherIsChild && !isLayoutInside(other.layout, layout)) {
        return true;
      }
      return !currentIsChild && !otherIsChild && rectanglesOverlap(other.layout, layout);
    });
    if (conflict) {
      collisions.add(`${label} überlappt ein vorhandenes Element oder liegt nicht vollständig in seinem Behälter.`);
      return;
    }
    occupied.push({ layout, element });
  };

  for (const [bedIndex, bed] of backup.beds.entries()) {
    const normalized = normalizeGardenPlanText(bed.name);
    const matches = existingBeds.get(normalized) ?? [];
    if (matches.length > 1) {
      ambiguousNames.add(bed.name);
    }
    if (matches.length > 0) {
      duplicates.beds += 1;
      const existingPlants = new Set(matches[0].plants.map((plant) => createPlantKey(matches[0].name, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null)));
      const plantOccurrences = new Map<string, number>();
      for (const plant of matches[0].plants) {
        const key = createPlantKey(matches[0].name, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
        plantOccurrences.set(key, (plantOccurrences.get(key) ?? 0) + 1);
      }
      for (const plant of bed.plants) {
        const key = createPlantKey(bed.name, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
        if ((plantOccurrences.get(key) ?? 0) > 1) {
          ambiguousNames.add(`${bed.name} / ${plant.name} (${plant.planted})`);
        }
      }
      const filePlants = new Set<string>();
      for (const plant of bed.plants) {
        const key = createPlantKey(bed.name, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
        if (existingPlants.has(key) || filePlants.has(key)) {
          duplicates.plants += 1;
        } else {
          insert.plants += 1;
          filePlants.add(key);
        }
      }
    } else {
      insert.beds += 1;
      checkLayout(bed, `Beet „${bed.name}“`, { elementType: "bed", id: `bed:${bedIndex}`, name: bed.name });
      const filePlants = new Set<string>();
      for (const plant of bed.plants) {
        const key = createPlantKey(bed.name, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
        if (filePlants.has(key)) {
          duplicates.plants += 1;
        } else {
          insert.plants += 1;
          filePlants.add(key);
        }
      }
    }
  }

  const existingUnbeddedKeys = new Set(existing.unbeddedPlants.map((plant) =>
    createPlantKey(plant.locationType, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null),
  ));
  const unbeddedOccurrences = new Map<string, number>();
  for (const plant of existing.unbeddedPlants) {
    const key = createPlantKey(plant.locationType, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
    unbeddedOccurrences.set(key, (unbeddedOccurrences.get(key) ?? 0) + 1);
  }
  const fileUnbeddedKeys = new Set<string>();
  for (const plant of backup.unbeddedPlants) {
    const key = createPlantKey(plant.locationType, plant.name, plant.planted, plant.category ?? null, plant.variety ?? null);
    if ((unbeddedOccurrences.get(key) ?? 0) > 1) {
      ambiguousNames.add(`${plant.locationType} / ${plant.name} (${plant.planted})`);
    }
    if (existingUnbeddedKeys.has(key) || fileUnbeddedKeys.has(key)) {
      duplicates.plants += 1;
    } else {
      insert.plants += 1;
      fileUnbeddedKeys.add(key);
    }
  }

  for (const [pathIndex, path] of backup.paths.entries()) {
    const matches = existingPaths.get(normalizeGardenPlanText(path.name)) ?? [];
    if (matches.length > 1) {
      ambiguousNames.add(path.name);
    }
    if (matches.length > 0) {
      duplicates.paths += 1;
    } else {
      insert.paths += 1;
      if ("objectType" in path) {
        const reference = path.container;
        const parent = reference
          ? "bed" in reference
            ? backup.beds[reference.bed]
            : backup.paths[reference.object]
          : null;
        checkLayout(path, `${getGardenObjectLabel(path.objectType)} „${path.name}“`, {
          elementType: "object",
          id: `object:${pathIndex}`,
          name: path.name,
          objectType: path.objectType,
          containerName: parent?.name ?? null,
        });
      } else {
        checkLayout(path, `Weg „${path.name}“`, { elementType: "path", id: `path:${pathIndex}`, name: path.name });
      }
    }
  }

  const existingReminders = new Set(existing.reminders.map((item) => createReminderKey(item.title, item.date, item.type)));
  const fileReminders = new Set<string>();
  for (const reminder of backup.reminders) {
    const key = createReminderKey(reminder.title, reminder.date, reminder.type);
    if (existingReminders.has(key) || fileReminders.has(key)) {
      duplicates.reminders += 1;
    } else {
      insert.reminders += 1;
      fileReminders.add(key);
    }
  }

  const existingSeeds = new Set(existing.seeds.map((item) => createSeedKey(item.name, item.expiry, item.location, item.category ?? null, item.variety ?? null)));
  const fileSeeds = new Set<string>();
  for (const seed of backup.seeds) {
    const key = createSeedKey(seed.name, seed.expiry ?? null, seed.location ?? null, seed.category ?? null, seed.variety ?? null);
    if (existingSeeds.has(key) || fileSeeds.has(key)) {
      duplicates.seeds += 1;
    } else {
      insert.seeds += 1;
      fileSeeds.add(key);
    }
  }

  const existingJournal = new Set(existing.journalEntries.map((item) => createJournalKey(
    item.date,
    item.title,
    item.plantKey,
    item.content,
    item.seedKey ?? null,
    item.entryType ?? "notiz",
    item.tags ?? [],
  )));
  const fileJournal = new Set<string>();
  for (const entry of backup.journalEntries) {
    const key = createJournalKey(
      entry.date ?? null,
      entry.title ?? null,
      getBackupPlantKey(backup, entry.plant),
      entry.content,
      getBackupSeedKey(backup, entry.seed),
      entry.entryType,
      entry.tags,
    );
    if (existingJournal.has(key) || fileJournal.has(key)) {
      duplicates.journalEntries += 1;
    } else {
      insert.journalEntries += 1;
      fileJournal.add(key);
    }
  }

  const existingHarvest = new Set(existing.harvestEntries.map((item) => createHarvestKey(item.date, item.plantKey, item.quantity, item.notes)));
  const fileHarvest = new Set<string>();
  for (const entry of backup.harvestEntries) {
    const plantKey = getBackupPlantKey(backup, entry.plant);
    const key = createHarvestKey(entry.date, plantKey, entry.quantity, entry.notes ?? null);
    if (existingHarvest.has(key) || fileHarvest.has(key)) {
      duplicates.harvestEntries += 1;
    } else {
      insert.harvestEntries += 1;
      fileHarvest.add(key);
    }
  }

  duplicates.photos = backup.photos.length;
  const settingsChanged = JSON.stringify({
    gridCellSizeCm: existing.garden.gridCellSizeCm,
    gridColumns: existing.garden.gridColumns ?? null,
    gridRows: existing.garden.gridRows ?? null,
    gardenWidthM: existing.garden.gardenWidthM,
    gardenLengthM: existing.garden.gardenLengthM,
    locationLabel: existing.garden.locationLabel,
    locationLat: existing.garden.locationLat,
    locationLon: existing.garden.locationLon,
    rainwaterRoofAreaM2: existing.garden.rainwaterRoofAreaM2 ?? null,
    rainwaterTankCapacityLiters: existing.garden.rainwaterTankCapacityLiters ?? null,
    rainwaterRunoffCoefficient: existing.garden.rainwaterRunoffCoefficient ?? null,
  }) !== JSON.stringify({
    gridCellSizeCm: backup.garden.gridCellSizeCm,
    gridColumns: backup.garden.gridColumns ?? null,
    gridRows: backup.garden.gridRows ?? null,
    gardenWidthM: backup.garden.gardenWidthM ?? null,
    gardenLengthM: backup.garden.gardenLengthM ?? null,
    locationLabel: backup.garden.locationLabel,
    locationLat: backup.garden.locationLat,
    locationLon: backup.garden.locationLon,
    rainwaterRoofAreaM2: backup.garden.rainwaterRoofAreaM2 === undefined
      ? existing.garden.rainwaterRoofAreaM2 ?? null
      : backup.garden.rainwaterRoofAreaM2,
    rainwaterTankCapacityLiters: backup.garden.rainwaterTankCapacityLiters === undefined
      ? existing.garden.rainwaterTankCapacityLiters ?? null
      : backup.garden.rainwaterTankCapacityLiters,
    rainwaterRunoffCoefficient: backup.garden.rainwaterRunoffCoefficient === undefined
      ? existing.garden.rainwaterRunoffCoefficient ?? null
      : backup.garden.rainwaterRunoffCoefficient,
  });

  return {
    insert,
    duplicates,
    collisions: [...collisions],
    ambiguousNames: [...ambiguousNames],
    photosSkipped: backup.photos.length,
    settingsChanged,
  };
}
