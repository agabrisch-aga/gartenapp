import { describe, expect, it } from "vitest";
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
import { gardenBackupSchema, type GardenBackup } from "./garden-backup";
import { BackupRequestError, restoreBackup } from "./garden-backup-restore";
import { getGardenGrid } from "./garden-grid";

const timestamp = "2026-01-01T00:00:00.000Z";
type Row = { id: string; [key: string]: unknown };
type BedRow = Row & { plants: Row[] };
type State = {
  beds: BedRow[];
  plants: Row[];
  paths: Row[];
  reminders: Row[];
  journalEntries: Row[];
  harvestEntries: Row[];
  seeds: Row[];
  gardenUpdates: Row[];
};

function emptyState(): State {
  return { beds: [], plants: [], paths: [], reminders: [], journalEntries: [], harvestEntries: [], seeds: [], gardenUpdates: [] };
}

function createFakeDb(initial: Partial<State> = {}) {
  const state: State = { ...emptyState(), ...initial };
  let counter = 0;
  const tableName = (table: unknown) => {
    if (table === beds) return "bed";
    if (table === plants) return "plant";
    if (table === gardenPaths) return "path";
    if (table === reminders) return "reminder";
    if (table === journalEntries) return "journal";
    if (table === harvestEntries) return "harvest";
    if (table === seeds) return "seed";
    throw new Error("Unbekannte Tabelle");
  };
  const rowsFor = (table: unknown): Row[] => {
    if (table === beds) return state.beds;
    if (table === plants) return state.plants;
    if (table === gardenPaths) return state.paths;
    if (table === reminders) return state.reminders;
    if (table === journalEntries) return state.journalEntries;
    if (table === harvestEntries) return state.harvestEntries;
    if (table === seeds) return state.seeds;
    throw new Error("Unbekannte Tabelle");
  };
  const db = {
    query: { beds: { findMany: async () => state.beds } },
    select: () => ({
      from: (table: unknown) => ({ where: async () => rowsFor(table) }),
    }),
    insert: (table: unknown) => ({
      values: (values: Record<string, unknown>) => {
        const name = tableName(table);
        const row = { ...values, id: `${name}-${++counter}`, createdAt: timestamp, updatedAt: timestamp } as Row;
        if (table === beds) {
          state.beds.push({ ...row, plants: [] });
        } else if (table === plants) {
          state.plants.push(row);
          if (values.bedId) {
            const bed = state.beds.find((item) => item.id === values.bedId);
            if (!bed) throw new Error("Beet für Pflanze fehlt");
            bed.plants.push(row);
          }
        } else {
          rowsFor(table).push(row);
        }
        const result = Promise.resolve([row]);
        return Object.assign(result, { returning: async () => [row] });
      },
    }),
    update: () => ({
      set: (values: Record<string, unknown>) => ({
        where: async () => {
          state.gardenUpdates.push({ ...values, id: `update-${++counter}` });
          return [];
        },
      }),
    }),
  };
  return { db: db as unknown as Parameters<typeof restoreBackup>[0], state };
}

const auth: AuthContext = {
  user: { id: "user-1", email: "test@example.invalid", displayName: "Test" },
  garden: {
    id: "garden-1",
    name: "Aktueller Garten",
    ...getGardenGrid({ gridCellSizeCm: null }),
    locationLabel: null,
    locationLat: null,
    locationLon: null,
    rainwaterRoofAreaM2: null,
    rainwaterTankCapacityLiters: null,
    rainwaterRunoffCoefficient: null,
  },
  sessionTokenHash: "hash",
};

function validBackup(): GardenBackup {
  return gardenBackupSchema.parse({
    format: "gartenapp-backup",
    version: 1,
    exportedAt: "2026-12-24T12:00:00.000Z",
    garden: {
      name: "Backupgarten",
      gridCellSizeCm: 25,
      gridColumns: 24,
      gridRows: 48,
      gardenWidthM: 6,
      gardenLengthM: 12,
      locationLabel: null,
      locationLat: null,
      locationLon: null,
      rainwaterRoofAreaM2: 120,
      rainwaterTankCapacityLiters: 5000,
      rainwaterRunoffCoefficient: 0.85,
    },
    beds: [{
      name: "Backupbeet",
      color: "#059669",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 2,
      rotation: 0,
      plants: [{ name: "Tomate", emoji: "🍅", planted: "2026-04-01", bedUntil: "2026-10-15", height: "80–120 cm", waterNeeds: "hoch", status: "wachsend", category: "Tomate", variety: "Primabella", seed: 0 }],
    }],
    paths: [{ name: "Backupweg", surface: "kies", layoutX: 3, layoutY: 0, layoutWidth: 1, layoutHeight: 2 }],
    reminders: [{ title: "Gießen", date: "2026-06-01", type: "giessen", done: false, priority: "normal" }],
    journalEntries: [{ plant: { bed: 0, plant: 0 }, date: "2026-06-02", title: "Wachstum", content: "Neuer Trieb", mood: null }],
    harvestEntries: [{ plant: { bed: 0, plant: 0 }, date: "2026-07-01", quantity: 1.5, notes: null }],
    seeds: [{ name: "Tomate", category: "Tomate", variety: "Primabella", quantity: 5, expiry: null, location: null }],
    photos: [{ plant: { bed: 0, plant: 0 }, date: "2026-06-02", note: "Blatt", createdAt: timestamp }],
  });
}

describe("restoreBackup", () => {
  it("stellt fehlende Daten wieder her und bleibt bei Wiederholung idempotent", async () => {
    const { db, state } = createFakeDb();
    const backup = validBackup();

    const first = await restoreBackup(db, auth, backup, false);
    expect(first.inserted).toEqual({ beds: 1, paths: 1, plants: 1, reminders: 1, journalEntries: 1, harvestEntries: 1, seeds: 1, photos: 0 });
    expect(first.skippedPhotos).toBe(1);
    expect(first.settingsApplied).toBe(false);
    expect(state.beds).toHaveLength(1);
    expect(state.beds[0].plants).toHaveLength(1);
    expect(state.beds[0].plants[0]).toMatchObject({ category: "Tomate", variety: "Primabella", seedId: state.seeds[0].id, bedUntil: "2026-10-15", height: "80–120 cm" });
    expect(state.seeds[0]).toMatchObject({ category: "Tomate", variety: "Primabella" });
    expect(state.paths).toHaveLength(1);
    expect(state.journalEntries).toHaveLength(1);
    expect(state.harvestEntries).toHaveLength(1);
    expect(state.gardenUpdates).toHaveLength(0);

    const second = await restoreBackup(db, auth, backup, false);
    expect(second.inserted).toEqual({ beds: 0, paths: 0, plants: 0, reminders: 0, journalEntries: 0, harvestEntries: 0, seeds: 0, photos: 0 });
    expect(second.skippedDuplicates).toEqual({ beds: 1, paths: 1, plants: 1, reminders: 1, journalEntries: 1, harvestEntries: 1, seeds: 1, photos: 1 });
    expect(state.beds).toHaveLength(1);
    expect(state.beds[0].plants).toHaveLength(1);
    expect(state.paths).toHaveLength(1);
    expect(state.journalEntries).toHaveLength(1);
    expect(state.harvestEntries).toHaveLength(1);
  });

  it("stellt Saatgut-Verknüpfungen im Tagebuch wieder her", async () => {
    const { db, state } = createFakeDb();
    const backup = validBackup();
    backup.journalEntries[0].plant = null;
    backup.journalEntries[0].seed = 0;

    await restoreBackup(db, auth, backup, false);
    expect(state.journalEntries[0]).toMatchObject({ plantId: null, seedId: state.seeds[0].id });

    const second = await restoreBackup(db, auth, backup, false);
    expect(second.inserted.journalEntries).toBe(0);
    expect(second.skippedDuplicates.journalEntries).toBe(1);
    expect(state.journalEntries).toHaveLength(1);
  });

  it("stellt undatierte Erfahrungen mit Typ und Tags idempotent wieder her", async () => {
    const { db, state } = createFakeDb();
    const backup = validBackup();
    backup.journalEntries[0] = {
      plant: null,
      seed: null,
      date: null,
      title: null,
      content: "Habanero keimt langsam",
      mood: null,
      entryType: "erfahrung",
      tags: ["Keimung", "Schärfe"],
    };

    await restoreBackup(db, auth, backup, false);
    expect(state.journalEntries[0]).toMatchObject({
      date: null,
      title: null,
      entryType: "erfahrung",
      tags: ["Keimung", "Schärfe"],
    });

    const second = await restoreBackup(db, auth, backup, false);
    expect(second.inserted.journalEntries).toBe(0);
    expect(second.skippedDuplicates.journalEntries).toBe(1);
    expect(state.journalEntries).toHaveLength(1);
  });

  it("stellt Pflanzen ohne Beet und ihre Referenzen idempotent wieder her", async () => {
    const { db, state } = createFakeDb();
    const backup = validBackup();
    backup.unbeddedPlants.push({
      name: "Basilikum",
      emoji: "🌿",
      planted: "2026-04-01",
      height: "30 cm",
      waterNeeds: "mittel",
      status: "gepflanzt",
      locationType: "topf",
    });
    backup.journalEntries.push({
      plant: { unbedded: 0 },
      date: "2026-06-03",
      title: "Topf kontrolliert",
      content: "Neues Blatt",
      mood: null,
      entryType: "notiz",
      tags: [],
    });
    backup.harvestEntries.push({
      plant: { unbedded: 0 },
      date: "2026-07-02",
      quantity: 1,
      notes: null,
    });

    const first = await restoreBackup(db, auth, backup, false);
    const potPlant = state.plants.find((plant) => plant.locationType === "topf");
    expect(first.inserted.plants).toBe(2);
    expect(potPlant).toMatchObject({ name: "Basilikum", bedId: null, locationType: "topf", height: "30 cm" });
    expect(state.journalEntries.some((entry) => entry.plantId === potPlant?.id)).toBe(true);
    expect(state.harvestEntries.some((entry) => entry.plantId === potPlant?.id)).toBe(true);

    const second = await restoreBackup(db, auth, backup, false);
    expect(second.inserted.plants).toBe(0);
    expect(second.inserted.journalEntries).toBe(0);
    expect(second.inserted.harvestEntries).toBe(0);
    expect(state.plants.filter((plant) => plant.locationType === "topf")).toHaveLength(1);
  });

  it("stellt Objekte und ihre Behälter-Referenzen idempotent wieder her", async () => {
    const { db, state } = createFakeDb();
    const backup = validBackup();
    backup.paths.push(
      {
        name: "Gewächshaus",
        objectType: "greenhouse",
        color: "#7FB3B0",
        volumeLiters: null,
        containerBedId: null,
        containerObjectId: null,
        layoutX: 4,
        layoutY: 0,
        layoutWidth: 4,
        layoutHeight: 3,
        rotation: 0,
        container: null,
      },
      {
        name: "Kräutersack",
        objectType: "plant_sack",
        color: "#A98455",
        volumeLiters: 40,
        containerBedId: null,
        containerObjectId: null,
        layoutX: 5,
        layoutY: 1,
        layoutWidth: 1,
        layoutHeight: 1,
        rotation: 0,
        container: { object: 1 },
      },
    );

    const first = await restoreBackup(db, auth, backup, false);
    expect(first.inserted.paths).toBe(3);
    const greenhouse = state.paths.find((path) => path.objectType === "greenhouse");
    const sack = state.paths.find((path) => path.objectType === "plant_sack");
    expect(sack).toMatchObject({ volumeLiters: 40, containerObjectId: greenhouse?.id });

    const second = await restoreBackup(db, auth, backup, false);
    expect(second.inserted.paths).toBe(0);
    expect(second.skippedDuplicates.paths).toBe(3);
    expect(state.paths).toHaveLength(3);
  });

  it("übernimmt Einstellungen nur auf ausdrücklichen Wunsch", async () => {
    const { db, state } = createFakeDb();
    const result = await restoreBackup(db, auth, validBackup(), true);

    expect(result.settingsApplied).toBe(true);
    expect(state.gardenUpdates).toHaveLength(1);
    expect(state.gardenUpdates[0]).toMatchObject({ gridCellSizeCm: 25, gridColumns: 24, gridRows: 48, gardenWidthM: 6, gardenLengthM: 12, rainwaterRoofAreaM2: 120, rainwaterTankCapacityLiters: 5000, rainwaterRunoffCoefficient: 0.85 });
  });

  it("erhält Regenwasser-Einstellungen beim Restore älterer Backups", async () => {
    const { db, state } = createFakeDb();
    const currentAuth: AuthContext = {
      ...auth,
      garden: {
        ...auth.garden,
        rainwaterRoofAreaM2: 80,
        rainwaterTankCapacityLiters: 3000,
        rainwaterRunoffCoefficient: 0.9,
      },
    };
    const backup = validBackup();
    delete backup.garden.rainwaterRoofAreaM2;
    delete backup.garden.rainwaterTankCapacityLiters;
    delete backup.garden.rainwaterRunoffCoefficient;

    await restoreBackup(db, currentAuth, backup, true);
    expect(state.gardenUpdates[0]).toMatchObject({
      rainwaterRoofAreaM2: 80,
      rainwaterTankCapacityLiters: 3000,
      rainwaterRunoffCoefficient: 0.9,
    });
  });

  it("blockiert Kollisionen vor allen Schreibzugriffen", async () => {
    const existing = emptyState();
    existing.beds.push({
      id: "existing-bed",
      gardenId: "garden-1",
      name: "Anderes Beet",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 2,
      rotation: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      plants: [],
    });
    const { db, state } = createFakeDb(existing);

    await expect(restoreBackup(db, auth, validBackup(), false)).rejects.toMatchObject<Partial<BackupRequestError>>({ status: 409 });
    expect(state.beds).toHaveLength(1);
    expect(state.paths).toHaveLength(0);
    expect(state.reminders).toHaveLength(0);
    expect(state.gardenUpdates).toHaveLength(0);
  });
});
