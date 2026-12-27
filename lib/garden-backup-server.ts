import { eq } from "drizzle-orm";
import {
  beds,
  gardenPaths,
  harvestEntries,
  journalEntries,
  plants,
  reminders,
  seeds,
} from "../db/schema";
import type { AuthContext } from "./auth";
import type { getDb } from "./db";
import {
  createPlantKey,
  createSeedKey,
  gardenBackupSchema,
  type BackupPlantRef,
  type ExistingBackupData,
  type GardenBackup,
} from "./garden-backup";
import { BED_GRID_COLUMNS, getLayoutEntries } from "./bed-layout";
import { getGardenElementDefaultLayout, isGardenObjectType } from "./garden-objects";
import type {
  BedWithPlants,
  GardenPath,
  HarvestEntry,
  JournalEntry,
  Photo,
  Plant,
  Reminder,
  Seed,
} from "../types";

type GardenDb = Pick<ReturnType<typeof getDb>, "query" | "select">;
type BackupGarden = AuthContext["garden"];

function byCreated<T extends { id: string; createdAt: string }>(items: T[]) {
  return [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

function toIsoDatetime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Ein Foto-Zeitstempel ist ungültig.");
  }
  return date.toISOString();
}

export function buildGardenBackup(input: {
  garden: BackupGarden;
  beds: BedWithPlants[];
  plants: Plant[];
  paths: GardenPath[];
  reminders: Reminder[];
  journalEntries: JournalEntry[];
  harvestEntries: HarvestEntry[];
  seeds: Seed[];
  photos: Photo[];
  exportedAt: string;
}): GardenBackup {
  const sortedBeds = byCreated(input.beds).map((bed) => ({ ...bed, plants: byCreated(bed.plants) }));
  const allPlants = byCreated(input.plants);
  const unbeddedPlants = allPlants.filter((plant) => plant.locationType !== "beet");
  const sortedSeeds = byCreated(input.seeds);
  const sortedPaths = byCreated(input.paths);
  const bedRefs = new Map(sortedBeds.map((bed, index) => [bed.id, index]));
  const pathRefs = new Map(sortedPaths.map((path, index) => [path.id, index]));
  const seedRefs = new Map(sortedSeeds.map((seed, index) => [seed.id, index]));
  const plantRefs = new Map<string, BackupPlantRef>();
  sortedBeds.forEach((bed, bedIndex) => {
    bed.plants.forEach((plant, plantIndex) => plantRefs.set(plant.id, { bed: bedIndex, plant: plantIndex }));
  });
  unbeddedPlants.forEach((plant, plantIndex) => plantRefs.set(plant.id, { unbedded: plantIndex }));
  const refFor = (plantId: string | null) => {
    if (plantId === null) {
      return null;
    }
    const ref = plantRefs.get(plantId);
    if (!ref) {
      throw new Error("Eine Pflanzenreferenz konnte nicht exportiert werden.");
    }
    return ref;
  };
  const requiredRef = (plantId: string) => {
    const ref = refFor(plantId);
    if (!ref) {
      throw new Error("Eine erforderliche Pflanzenreferenz fehlt.");
    }
    return ref;
  };
  const seedRefFor = (seedId: string | null) => {
    if (seedId === null) {
      return null;
    }
    const ref = seedRefs.get(seedId);
    if (ref === undefined) {
      throw new Error("Eine Saatgut-Referenz konnte nicht exportiert werden.");
    }
    return ref;
  };

  const backupPlant = (plant: Plant) => ({
    name: plant.name,
    emoji: plant.emoji,
    planted: plant.planted,
    bedUntil: plant.bedUntil,
    harvestStart: plant.harvestStart,
    harvestEnd: plant.harvestEnd,
    waterNeeds: plant.waterNeeds,
    status: plant.status,
    sunNeed: plant.sunNeed,
    height: plant.height,
    spacing: plant.spacing,
    companion: plant.companion,
    category: plant.category,
    variety: plant.variety,
    seed: seedRefFor(plant.seedId),
    locationType: plant.locationType,
  });

  return gardenBackupSchema.parse({
    format: "gartenapp-backup",
    version: 1,
    exportedAt: input.exportedAt,
    garden: {
      name: input.garden.name,
      gridCellSizeCm: input.garden.manualGridCellSizeCm,
      gridColumns: input.garden.gridColumns,
      gridRows: input.garden.gridRows,
      gardenWidthM: input.garden.gardenWidthM,
      gardenLengthM: input.garden.gardenLengthM,
      locationLabel: input.garden.locationLabel,
      locationLat: input.garden.locationLat,
      locationLon: input.garden.locationLon,
      rainwaterRoofAreaM2: input.garden.rainwaterRoofAreaM2,
      rainwaterTankCapacityLiters: input.garden.rainwaterTankCapacityLiters,
      rainwaterRunoffCoefficient: input.garden.rainwaterRunoffCoefficient,
    },
    beds: sortedBeds.map((bed) => ({
      name: bed.name,
      color: bed.color,
      layoutX: bed.layoutX,
      layoutY: bed.layoutY,
      layoutWidth: bed.layoutWidth,
      layoutHeight: bed.layoutHeight,
      rotation: bed.rotation,
      sunExposure: bed.sunExposure,
      soilMoisture: bed.soilMoisture,
      soilType: bed.soilType,
      plants: bed.plants.map(backupPlant),
    })),
    unbeddedPlants: unbeddedPlants.map(backupPlant),
    paths: sortedPaths.map((path) => {
      if (!isGardenObjectType(path.objectType)) {
        return {
          name: path.name,
          surface: path.surface,
          layoutX: path.layoutX,
          layoutY: path.layoutY,
          layoutWidth: path.layoutWidth,
          layoutHeight: path.layoutHeight,
        };
      }
      let container: { bed: number } | { object: number } | null = null;
      if (path.containerBedId) {
        const reference = bedRefs.get(path.containerBedId);
        if (reference === undefined) {
          throw new Error("Eine Behälter-Referenz konnte nicht exportiert werden.");
        }
        container = { bed: reference };
      } else if (path.containerObjectId) {
        const reference = pathRefs.get(path.containerObjectId);
        if (reference === undefined) {
          throw new Error("Eine Behälter-Referenz konnte nicht exportiert werden.");
        }
        container = { object: reference };
      }
      return {
        name: path.name,
        objectType: path.objectType,
        color: path.color,
        volumeLiters: path.volumeLiters,
        containerBedId: null,
        containerObjectId: null,
        layoutX: path.layoutX,
        layoutY: path.layoutY,
        layoutWidth: path.layoutWidth,
        layoutHeight: path.layoutHeight,
        rotation: path.rotation,
        container,
      };
    }),
    reminders: byCreated(input.reminders).map((reminder) => ({
      title: reminder.title,
      date: reminder.date,
      type: reminder.type,
      done: reminder.done,
      priority: reminder.priority,
    })),
    journalEntries: byCreated(input.journalEntries).map((entry) => ({
      plant: refFor(entry.plantId),
      seed: seedRefFor(entry.seedId ?? null),
      date: entry.date,
      title: entry.title,
      content: entry.content,
      mood: entry.mood,
      entryType: entry.entryType,
      tags: entry.tags,
    })),
    harvestEntries: byCreated(input.harvestEntries).map((entry) => ({
      plant: requiredRef(entry.plantId),
      date: entry.date,
      quantity: entry.quantity,
      notes: entry.notes,
    })),
    seeds: sortedSeeds.map((seed) => ({
      name: seed.name,
      category: seed.category,
      variety: seed.variety,
      quantity: seed.quantity,
      expiry: seed.expiry,
      location: seed.location,
    })),
    photos: byCreated(input.photos).map((photo) => ({
      plant: refFor(photo.plantId),
      date: photo.date,
      note: photo.note,
      createdAt: toIsoDatetime(photo.createdAt),
    })),
  });
}

export async function readBackupSnapshot(db: GardenDb, garden: BackupGarden, gridRows: number, gridColumns = BED_GRID_COLUMNS) {
  const gardenId = garden.id;
  const [bedRows, plantRows, pathRows, reminderRows, journalRows, harvestRows, seedRows] = await Promise.all([
    db.query.beds.findMany({ where: eq(beds.gardenId, gardenId), with: { plants: true } }),
    db.select().from(plants).where(eq(plants.gardenId, gardenId)),
    db.select().from(gardenPaths).where(eq(gardenPaths.gardenId, gardenId)),
    db.select().from(reminders).where(eq(reminders.gardenId, gardenId)),
    db.select().from(journalEntries).where(eq(journalEntries.gardenId, gardenId)),
    db.select().from(harvestEntries).where(eq(harvestEntries.gardenId, gardenId)),
    db.select().from(seeds).where(eq(seeds.gardenId, gardenId)),
  ]);
  const plantKeys = new Map<string, string>();
  const bedNames = new Map(bedRows.map((bed) => [bed.id, bed.name]));
  for (const plant of plantRows) {
    const location = plant.bedId ? bedNames.get(plant.bedId) : plant.locationType;
    if (!location) {
      throw new Error("Eine vorhandene Pflanzenreferenz ist inkonsistent.");
    }
    plantKeys.set(plant.id, createPlantKey(location, plant.name, plant.planted, plant.category, plant.variety));
  }
  const plantKeyFor = (plantId: string | null) => {
    if (plantId === null) {
      return null;
    }
    const key = plantKeys.get(plantId);
    if (!key) {
      throw new Error("Eine vorhandene Pflanzenreferenz ist inkonsistent.");
    }
    return key;
  };
  const seedKeys = new Map(seedRows.map((seed) => [
    seed.id,
    createSeedKey(seed.name, seed.expiry, seed.location, seed.category, seed.variety),
  ]));
  const seedKeyFor = (seedId: string | null | undefined) => {
    if (seedId === null || seedId === undefined) {
      return null;
    }
    const key = seedKeys.get(seedId);
    if (!key) {
      throw new Error("Eine vorhandene Saatgut-Referenz ist inkonsistent.");
    }
    return key;
  };
  const pathNames = new Map(pathRows.map((path) => [path.id, path.name]));
  const layoutItems = [
    ...bedRows.map((bed) => ({ ...bed, elementType: "bed" as const, defaultLayoutWidth: 4, defaultLayoutHeight: 2 })),
    ...pathRows.map((path) => {
      const defaults = getGardenElementDefaultLayout(path.objectType);
      const base = { ...path, defaultLayoutWidth: defaults.width, defaultLayoutHeight: defaults.height };
      return isGardenObjectType(path.objectType)
        ? { ...base, elementType: "object" as const }
        : { ...base, elementType: "path" as const };
    }),
  ];
  const layoutEntries = getLayoutEntries(layoutItems, gridRows, gridColumns);
  const existing: ExistingBackupData = {
    garden: {
      gridCellSizeCm: garden.manualGridCellSizeCm,
      gridColumns: garden.gridColumns,
      gridRows: garden.gridRows,
      gardenWidthM: garden.gardenWidthM,
      gardenLengthM: garden.gardenLengthM,
      locationLabel: garden.locationLabel,
      locationLat: garden.locationLat,
      locationLon: garden.locationLon,
      rainwaterRoofAreaM2: garden.rainwaterRoofAreaM2,
      rainwaterTankCapacityLiters: garden.rainwaterTankCapacityLiters,
      rainwaterRunoffCoefficient: garden.rainwaterRunoffCoefficient,
    },
    beds: bedRows.map((bed) => ({
      id: bed.id,
      name: bed.name,
      plants: bed.plants.map((plant) => ({ id: plant.id, name: plant.name, planted: plant.planted, category: plant.category, variety: plant.variety })),
    })),
    unbeddedPlants: plantRows.filter((plant) => plant.locationType !== "beet").map((plant) => ({
      id: plant.id,
      name: plant.name,
      planted: plant.planted,
      category: plant.category,
      variety: plant.variety,
      locationType: plant.locationType,
    })),
    paths: pathRows.map((path) => ({ id: path.id, name: path.name })),
    reminders: reminderRows.map((reminder) => ({ title: reminder.title, date: reminder.date, type: reminder.type })),
    journalEntries: journalRows.map((entry) => ({
      date: entry.date,
      title: entry.title,
      content: entry.content,
      plantKey: plantKeyFor(entry.plantId),
      seedKey: seedKeyFor(entry.seedId),
      entryType: entry.entryType,
      tags: entry.tags,
    })),
    harvestEntries: harvestRows.map((entry) => ({
      date: entry.date,
      quantity: entry.quantity,
      notes: entry.notes,
      plantKey: plantKeyFor(entry.plantId),
    })),
    seeds: seedRows.map((seed) => ({ name: seed.name, expiry: seed.expiry, location: seed.location, category: seed.category, variety: seed.variety })),
    layouts: layoutEntries.map((entry) => entry.layout),
    layoutElements: layoutEntries.map((entry) => {
      if (entry.bed.elementType === "bed") {
        return {
          layout: entry.layout,
          element: { elementType: "bed" as const, id: entry.bed.id, name: entry.bed.name },
        };
      }
      const path = entry.bed;
      return {
        layout: entry.layout,
        element: {
          elementType: path.elementType,
          id: path.id,
          name: path.name,
          objectType: path.objectType,
          containerName: path.containerBedId
            ? bedNames.get(path.containerBedId) ?? null
            : path.containerObjectId
              ? pathNames.get(path.containerObjectId) ?? null
              : null,
        },
      };
    }),
  };

  return { existing, bedRows, plantRows, pathRows, reminderRows, journalRows, harvestRows, seedRows };
}
