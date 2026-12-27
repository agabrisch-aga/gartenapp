import { and, eq } from "drizzle-orm";
import {
  beds,
  gardens,
  gardenPaths,
  harvestEntries,
  journalEntries,
  plants,
  reminders,
  seeds,
} from "../db/schema";
import type { AuthContext } from "./auth";
import type { getDb } from "./db";
import { BED_GRID_COLUMNS, readBedLayout } from "./bed-layout";
import {
  createBackupPreview,
  createHarvestKey,
  createJournalKey,
  createPlantKey,
  createReminderKey,
  createSeedKey,
  getBackupPlantKey,
  getBackupPlantRefKey,
  getBackupSeedKey,
  normalizeGardenBackup,
  type BackupCounts,
  type BackupPreview,
  type GardenBackup,
} from "./garden-backup";
import { readBackupSnapshot } from "./garden-backup-server";
import { getGardenGrid } from "./garden-grid";
import { getGardenLayoutRowsError } from "./validations";
import { normalizeGardenPlanText } from "./garden-plan";

type GardenDb = Pick<ReturnType<typeof getDb>, "query" | "select" | "insert" | "update">;

export class BackupRequestError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function emptyCounts(): BackupCounts {
  return { beds: 0, paths: 0, plants: 0, reminders: 0, journalEntries: 0, harvestEntries: 0, seeds: 0, photos: 0 };
}

function assertRestorable(preview: BackupPreview) {
  if (preview.ambiguousNames.length > 0) {
    throw new BackupRequestError(`Mehrdeutige vorhandene Namen: ${preview.ambiguousNames.join(", ")}`, 409);
  }
  if (preview.collisions.length > 0) {
    throw new BackupRequestError(preview.collisions.slice(0, 5).join(" "), 409);
  }
}

export async function readSnapshot(db: GardenDb, auth: AuthContext, gridRows: number, gridColumns = BED_GRID_COLUMNS) {
  try {
    return await readBackupSnapshot(db, auth.garden, gridRows, gridColumns);
  } catch (error) {
    throw new BackupRequestError(error instanceof Error ? error.message : "Der vorhandene Garten konnte nicht gelesen werden.", 409);
  }
}

export async function restoreBackup(
  db: GardenDb,
  auth: AuthContext,
  backup: GardenBackup,
  applySettings: boolean,
) {
  backup = normalizeGardenBackup(backup);
  const targetGrid = applySettings ? getGardenGrid(backup.garden) : auth.garden;
  const snapshot = await readSnapshot(db, auth, targetGrid.gridRows, targetGrid.gridColumns);
  const preview = createBackupPreview(backup, snapshot.existing, targetGrid.gridRows, targetGrid.gridColumns);
  assertRestorable(preview);

  if (applySettings) {
    for (const item of [...snapshot.bedRows, ...snapshot.pathRows]) {
      const layout = readBedLayout(item);
      if (layout && getGardenLayoutRowsError(layout, targetGrid.gridRows, targetGrid.gridColumns)) {
        throw new BackupRequestError("Die Backup-Einstellungen passen nicht zu allen vorhandenen Beeten und Wegen.", 409);
      }
    }
  }

  const inserted = emptyCounts();
  const skipped = emptyCounts();
  const gardenId = auth.garden.id;
  const bedIdsByName = new Map(snapshot.bedRows.map((bed) => [normalizeGardenPlanText(bed.name), bed.id]));
  const pathIdsByName = new Map(snapshot.pathRows.map((path) => [normalizeGardenPlanText(path.name), path.id]));
  const pathIds = new Map<number, string>();
  const bedIds = new Map<number, string>();
  const plantIds = new Map<string, string>();
  const plantIdsByKey = new Map<string, string>();
  const plantKeysByBed = new Map<string, Set<string>>();
  for (const bed of snapshot.bedRows) {
    const keys = new Set<string>();
    for (const plant of bed.plants) {
      const key = createPlantKey(bed.name, plant.name, plant.planted, plant.category, plant.variety);
      keys.add(key);
      plantIdsByKey.set(key, plant.id);
    }
    plantKeysByBed.set(bed.id, keys);
  }

  const unbeddedPlantKeys = new Set<string>();
  for (const plant of snapshot.existing.unbeddedPlants) {
    const key = createPlantKey(plant.locationType, plant.name, plant.planted, plant.category, plant.variety);
    unbeddedPlantKeys.add(key);
    plantIdsByKey.set(key, plant.id);
  }

  for (const [index, bed] of backup.beds.entries()) {
    const normalized = normalizeGardenPlanText(bed.name);
    const existingId = bedIdsByName.get(normalized);
    if (existingId) {
      bedIds.set(index, existingId);
      skipped.beds += 1;
      continue;
    }
    const [created] = await db.insert(beds).values({
      gardenId,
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
    }).returning({ id: beds.id });
    if (!created) {
      throw new Error("Beet konnte nicht wiederhergestellt werden.");
    }
    bedIds.set(index, created.id);
    bedIdsByName.set(normalized, created.id);
    plantKeysByBed.set(created.id, new Set());
    inserted.beds += 1;
  }

  const visitingPaths = new Set<number>();
  const insertPath = async (index: number): Promise<string> => {
    const knownId = pathIds.get(index);
    if (knownId) {
      return knownId;
    }
    if (visitingPaths.has(index)) {
      throw new BackupRequestError("Zyklische Behälter-Referenz im Backup.", 409);
    }
    const path = backup.paths[index];
    if (!path) {
      throw new BackupRequestError("Eine Behälter-Referenz ist ungültig.", 409);
    }
    visitingPaths.add(index);
    const normalized = normalizeGardenPlanText(path.name);
    const existingId = pathIdsByName.get(normalized);
    if (existingId) {
      pathIds.set(index, existingId);
      visitingPaths.delete(index);
      skipped.paths += 1;
      return existingId;
    }

    let containerBedId: string | null = null;
    let containerObjectId: string | null = null;
    if ("objectType" in path && path.container) {
      if ("bed" in path.container) {
        const parentId = bedIds.get(path.container.bed);
        if (!parentId) {
          throw new BackupRequestError("Eine Beet-Behälterreferenz konnte nicht aufgelöst werden.", 409);
        }
        containerBedId = parentId;
      } else {
        containerObjectId = await insertPath(path.container.object);
      }
    }

    const [created] = await db.insert(gardenPaths).values("objectType" in path ? {
      gardenId,
      name: path.name,
      surface: "erde",
      objectType: path.objectType,
      volumeLiters: path.volumeLiters,
      containerBedId,
      containerObjectId,
      color: path.color,
      layoutX: path.layoutX,
      layoutY: path.layoutY,
      layoutWidth: path.layoutWidth,
      layoutHeight: path.layoutHeight,
      rotation: path.rotation ?? 0,
    } : {
      gardenId,
      name: path.name,
      surface: path.surface,
      objectType: "path",
      volumeLiters: null,
      containerBedId: null,
      containerObjectId: null,
      color: "#D7CDBB",
      layoutX: path.layoutX,
      layoutY: path.layoutY,
      layoutWidth: path.layoutWidth,
      layoutHeight: path.layoutHeight,
      rotation: 0,
    }).returning({ id: gardenPaths.id });
    if (!created) {
      throw new Error("Element konnte nicht wiederhergestellt werden.");
    }
    pathIds.set(index, created.id);
    pathIdsByName.set(normalized, created.id);
    visitingPaths.delete(index);
    inserted.paths += 1;
    return created.id;
  };
  for (const index of backup.paths.keys()) {
    await insertPath(index);
  }

  const seedIdsByKey = new Map(snapshot.seedRows.map((item) => [
    createSeedKey(item.name, item.expiry, item.location, item.category, item.variety),
    item.id,
  ]));
  const seedIds = new Map<number, string>();
  for (const [index, seed] of backup.seeds.entries()) {
    const key = createSeedKey(seed.name, seed.expiry ?? null, seed.location ?? null, seed.category ?? null, seed.variety ?? null);
    const existingId = seedIdsByKey.get(key);
    if (existingId) {
      seedIds.set(index, existingId);
      skipped.seeds += 1;
      continue;
    }
    const [created] = await db.insert(seeds).values({ ...seed, gardenId }).returning({ id: seeds.id });
    if (!created) {
      throw new Error("Saatgut konnte nicht wiederhergestellt werden.");
    }
    seedIds.set(index, created.id);
    seedIdsByKey.set(key, created.id);
    inserted.seeds += 1;
  }

  for (const [bedIndex, bed] of backup.beds.entries()) {
    const bedId = bedIds.get(bedIndex);
    if (!bedId) {
      throw new Error("Eine Beetreferenz konnte nicht aufgelöst werden.");
    }
    const keys = plantKeysByBed.get(bedId) ?? new Set<string>();
    plantKeysByBed.set(bedId, keys);
    for (const [plantIndex, plant] of bed.plants.entries()) {
      const key = createPlantKey(bed.name, plant.name, plant.planted, plant.category, plant.variety);
      const refKey = `${bedIndex}:${plantIndex}`;
      if (keys.has(key)) {
        skipped.plants += 1;
        const existingPlantId = plantIdsByKey.get(key);
        if (existingPlantId) {
          plantIds.set(refKey, existingPlantId);
        }
        continue;
      }
      const seedId = plant.seed === null || plant.seed === undefined ? null : seedIds.get(plant.seed);
      if (plant.seed !== null && plant.seed !== undefined && !seedId) {
        throw new Error("Eine Saatgut-Referenz konnte nicht aufgelöst werden.");
      }
      const [created] = await db.insert(plants).values({
        gardenId,
        bedId,
        locationType: plant.locationType,
        name: plant.name,
        emoji: plant.emoji,
        planted: plant.planted,
        bedUntil: plant.bedUntil ?? null,
        harvestStart: plant.harvestStart ?? null,
        harvestEnd: plant.harvestEnd ?? null,
        waterNeeds: plant.waterNeeds,
        status: plant.status,
        sunNeed: plant.sunNeed ?? null,
        height: plant.height ?? null,
        spacing: plant.spacing ?? null,
        companion: plant.companion ?? null,
        category: plant.category ?? null,
        variety: plant.variety ?? null,
        seedId,
      }).returning({ id: plants.id });
      if (!created) {
        throw new Error("Pflanze konnte nicht wiederhergestellt werden.");
      }
      plantIds.set(refKey, created.id);
      plantIdsByKey.set(key, created.id);
      keys.add(key);
      inserted.plants += 1;
    }
  }

  for (const [plantIndex, plant] of backup.unbeddedPlants.entries()) {
    const key = createPlantKey(plant.locationType, plant.name, plant.planted, plant.category, plant.variety);
    const refKey = getBackupPlantRefKey({ unbedded: plantIndex });
    if (unbeddedPlantKeys.has(key)) {
      skipped.plants += 1;
      const existingPlantId = plantIdsByKey.get(key);
      if (existingPlantId) {
        plantIds.set(refKey, existingPlantId);
      }
      continue;
    }
    const seedId = plant.seed === null || plant.seed === undefined ? null : seedIds.get(plant.seed);
    if (plant.seed !== null && plant.seed !== undefined && !seedId) {
      throw new Error("Eine Saatgut-Referenz konnte nicht aufgelöst werden.");
    }
    const [created] = await db.insert(plants).values({
      gardenId,
      bedId: null,
      locationType: plant.locationType,
      name: plant.name,
      emoji: plant.emoji,
      planted: plant.planted,
      bedUntil: plant.bedUntil ?? null,
      harvestStart: plant.harvestStart ?? null,
      harvestEnd: plant.harvestEnd ?? null,
      waterNeeds: plant.waterNeeds,
      status: plant.status,
      sunNeed: plant.sunNeed ?? null,
      height: plant.height ?? null,
      spacing: plant.spacing ?? null,
      companion: plant.companion ?? null,
      category: plant.category ?? null,
      variety: plant.variety ?? null,
      seedId,
    }).returning({ id: plants.id });
    if (!created) {
      throw new Error("Pflanze konnte nicht wiederhergestellt werden.");
    }
    plantIds.set(refKey, created.id);
    plantIdsByKey.set(key, created.id);
    unbeddedPlantKeys.add(key);
    inserted.plants += 1;
  }

  const reminderKeys = new Set(snapshot.reminderRows.map((item) => createReminderKey(item.title, item.date, item.type)));
  for (const reminder of backup.reminders) {
    const key = createReminderKey(reminder.title, reminder.date, reminder.type);
    if (reminderKeys.has(key)) {
      skipped.reminders += 1;
      continue;
    }
    await db.insert(reminders).values({ ...reminder, gardenId });
    reminderKeys.add(key);
    inserted.reminders += 1;
  }

  const journalKeys = new Set(snapshot.existing.journalEntries.map((item) => createJournalKey(
    item.date,
    item.title,
    item.plantKey,
    item.content,
    item.seedKey ?? null,
    item.entryType ?? "notiz",
    item.tags ?? [],
  )));
  for (const entry of backup.journalEntries) {
    const plantKey = getBackupPlantKey(backup, entry.plant);
    const seedKey = getBackupSeedKey(backup, entry.seed);
    const key = createJournalKey(
      entry.date ?? null,
      entry.title ?? null,
      plantKey,
      entry.content,
      seedKey,
      entry.entryType,
      entry.tags,
    );
    if (journalKeys.has(key)) {
      skipped.journalEntries += 1;
      continue;
    }
    const plantId = entry.plant ? plantIds.get(getBackupPlantRefKey(entry.plant)) : null;
    if (entry.plant && !plantId) {
      throw new Error("Eine Tagebuch-Pflanzenreferenz konnte nicht aufgelöst werden.");
    }
    const seedId = entry.seed === null || entry.seed === undefined ? null : seedIds.get(entry.seed);
    if (entry.seed !== null && entry.seed !== undefined && !seedId) {
      throw new Error("Eine Tagebuch-Saatgutreferenz konnte nicht aufgelöst werden.");
    }
    await db.insert(journalEntries).values({
      gardenId,
      plantId,
      seedId,
      date: entry.date ?? null,
      title: entry.title ?? null,
      content: entry.content,
      mood: entry.mood,
      entryType: entry.entryType,
      tags: entry.tags,
    });
    journalKeys.add(key);
    inserted.journalEntries += 1;
  }

  const harvestKeys = new Set(snapshot.existing.harvestEntries.map((item) => createHarvestKey(item.date, item.plantKey, item.quantity, item.notes)));
  for (const entry of backup.harvestEntries) {
    const plantKey = getBackupPlantKey(backup, entry.plant);
    const key = createHarvestKey(entry.date, plantKey, entry.quantity, entry.notes ?? null);
    if (harvestKeys.has(key)) {
      skipped.harvestEntries += 1;
      continue;
    }
    const plantId = plantIds.get(getBackupPlantRefKey(entry.plant));
    if (!plantId) {
      throw new Error("Eine Ernte-Pflanzenreferenz konnte nicht aufgelöst werden.");
    }
    await db.insert(harvestEntries).values({
      gardenId,
      plantId,
      date: entry.date,
      quantity: entry.quantity,
      notes: entry.notes ?? null,
    });
    harvestKeys.add(key);
    inserted.harvestEntries += 1;
  }

  skipped.photos = backup.photos.length;
  if (applySettings) {
    await db.update(gardens).set({
      gridCellSizeCm: targetGrid.gridCellSizeCm,
      gridColumns: targetGrid.gridColumns,
      gridRows: targetGrid.gridRows,
      gardenWidthM: backup.garden.gardenWidthM ?? null,
      gardenLengthM: backup.garden.gardenLengthM ?? null,
      locationLabel: backup.garden.locationLabel,
      locationLat: backup.garden.locationLat,
      locationLon: backup.garden.locationLon,
      rainwaterRoofAreaM2: backup.garden.rainwaterRoofAreaM2 === undefined
        ? auth.garden.rainwaterRoofAreaM2
        : backup.garden.rainwaterRoofAreaM2,
      rainwaterTankCapacityLiters: backup.garden.rainwaterTankCapacityLiters === undefined
        ? auth.garden.rainwaterTankCapacityLiters
        : backup.garden.rainwaterTankCapacityLiters,
      rainwaterRunoffCoefficient: backup.garden.rainwaterRunoffCoefficient === undefined
        ? auth.garden.rainwaterRunoffCoefficient
        : backup.garden.rainwaterRunoffCoefficient,
      updatedAt: new Date().toISOString(),
    }).where(and(eq(gardens.id, gardenId), eq(gardens.ownerId, auth.user.id)));
  }

  return { inserted, skippedDuplicates: skipped, skippedPhotos: backup.photos.length, settingsApplied: applySettings };
}

