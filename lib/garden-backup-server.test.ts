import { describe, expect, it } from "vitest";
import type { AuthContext } from "./auth";
import { getGardenGrid } from "./garden-grid";
import { buildGardenBackup } from "./garden-backup-server";
import type { BedWithPlants, GardenPath, HarvestEntry, JournalEntry, Photo, Reminder, Seed } from "@/types";

const timestamp = "2026-01-01T00:00:00.000Z";
const garden: AuthContext["garden"] = {
  id: "garden-1",
  name: "Testgarten",
  ...getGardenGrid({ gridCellSizeCm: 25, gardenWidthM: 6, gardenLengthM: 12 }),
  locationLabel: null,
  locationLat: null,
  locationLon: null,
  rainwaterRoofAreaM2: 120,
  rainwaterTankCapacityLiters: 5000,
  rainwaterRunoffCoefficient: 0.85,
};

const plant = {
  id: "plant-1",
  gardenId: "garden-1",
  name: "Tomate",
  emoji: "🍅",
  bedId: "bed-1",
  locationType: "beet",
  planted: "2026-04-01",
  bedUntil: "2026-10-15",
  harvestStart: null,
  harvestEnd: null,
  waterNeeds: "hoch",
  status: "wachsend",
  sunNeed: null,
  height: "80–120 cm",
  spacing: null,
  companion: null,
  category: "Tomate",
  variety: "Primabella",
  seedId: "seed-1",
  createdAt: timestamp,
  updatedAt: timestamp,
} as BedWithPlants["plants"][number];

const bed = {
  id: "bed-1",
  gardenId: "garden-1",
  name: "Tomatenbeet",
  color: "#059669",
  layoutX: 0,
  layoutY: 0,
  layoutWidth: 2,
  layoutHeight: 3,
  rotation: 0,
  sunExposure: null,
  soilMoisture: null,
  soilType: null,
  createdAt: timestamp,
  updatedAt: timestamp,
  plants: [plant],
} as BedWithPlants;

describe("buildGardenBackup", () => {
  it("erhält manuelle Maße und Referenzen und lässt Bilddaten weg", () => {
    const path = { id: "path-1", gardenId: "garden-1", name: "Weg", surface: "kies", layoutX: 3, layoutY: 0, layoutWidth: 1, layoutHeight: 2, createdAt: timestamp, updatedAt: timestamp } as GardenPath;
    const reminder = { id: "reminder-1", gardenId: "garden-1", title: "Gießen", date: "2026-06-01", type: "giessen", done: false, priority: "normal", createdAt: timestamp } as Reminder;
    const journal = { id: "journal-1", gardenId: "garden-1", plantId: "plant-1", seedId: null, date: "2026-06-02", title: "Wachstum", content: "Neuer Trieb", mood: null, entryType: "beobachtung", tags: ["Wachstum"], createdAt: timestamp, updatedAt: timestamp } as JournalEntry;
    const seedJournal = { ...journal, id: "journal-2", plantId: null, seedId: "seed-1", title: "Aussaat" } as JournalEntry;
    const harvest = { id: "harvest-1", gardenId: "garden-1", plantId: "plant-1", date: "2026-07-01", quantity: 1.5, notes: null, createdAt: timestamp, updatedAt: timestamp } as HarvestEntry;
    const seed = { id: "seed-1", gardenId: "garden-1", name: "Tomate", category: "Tomate", variety: "Primabella", quantity: 5, expiry: null, location: null, createdAt: timestamp, updatedAt: timestamp } as Seed;
    const photo = { id: "photo-1", gardenId: "garden-1", plantId: "plant-1", url: "data:image/png;base64,geheim", date: "2026-06-02", note: "Blatt", createdAt: "2026-01-01 00:00:00.000+00", updatedAt: timestamp } as Photo;

    const input = {
      garden,
      beds: [bed],
      plants: [plant],
      paths: [path],
      reminders: [reminder],
      journalEntries: [journal, seedJournal],
      harvestEntries: [harvest],
      seeds: [seed],
      photos: [photo],
      exportedAt: "2026-12-24T12:00:00.000Z",
    };
    const backup = buildGardenBackup(input);

    expect(backup.garden.gridCellSizeCm).toBe(25);
    expect(backup.garden.gridColumns).toBe(24);
    expect(backup.garden.gridRows).toBe(48);
    expect(backup.garden.gardenWidthM).toBe(6);
    expect(backup.garden.rainwaterRoofAreaM2).toBe(120);
    expect(backup.garden.rainwaterTankCapacityLiters).toBe(5000);
    expect(backup.garden.rainwaterRunoffCoefficient).toBe(0.85);
    expect(backup.journalEntries[0].plant).toEqual({ bed: 0, plant: 0 });
    expect(backup.journalEntries[0].seed).toBeNull();
    expect(backup.journalEntries[0]).toMatchObject({ entryType: "beobachtung", tags: ["Wachstum"] });
    expect(backup.journalEntries[1]).toMatchObject({ plant: null, seed: 0, title: "Aussaat" });
    expect(backup.harvestEntries[0].plant).toEqual({ bed: 0, plant: 0 });
    expect(backup.beds[0].plants[0]).toMatchObject({ category: "Tomate", variety: "Primabella", seed: 0, bedUntil: "2026-10-15", height: "80–120 cm" });
    expect(backup.seeds[0]).toMatchObject({ category: "Tomate", variety: "Primabella" });
    expect(() => buildGardenBackup({ ...input, seeds: [] })).toThrow("Eine Saatgut-Referenz konnte nicht exportiert werden.");
    expect(backup.photos[0]).not.toHaveProperty("url");
    expect(backup.photos[0].createdAt).toBe(timestamp);
    expect(JSON.stringify(backup)).not.toContain("data:image");
    expect(JSON.stringify(backup)).not.toContain("geheim");
  });

  it("exportiert Pflanzen ohne Beet und ihre Referenzen", () => {
    const potPlant = {
      ...plant,
      id: "plant-pot",
      name: "Basilikum",
      bedId: null,
      locationType: "topf",
      seedId: null,
    } as BedWithPlants["plants"][number];
    const journal = {
      id: "journal-pot",
      gardenId: "garden-1",
      plantId: potPlant.id,
      seedId: null,
      date: "2026-06-02",
      title: "Topf kontrolliert",
      content: "Wurzeln gesund",
      mood: null,
      entryType: "notiz",
      tags: [],
      createdAt: timestamp,
    } as JournalEntry;
    const harvest = {
      id: "harvest-pot",
      gardenId: "garden-1",
      plantId: potPlant.id,
      date: "2026-07-01",
      quantity: 1,
      notes: null,
      createdAt: timestamp,
    } as HarvestEntry;
    const backup = buildGardenBackup({
      garden,
      beds: [],
      plants: [potPlant],
      paths: [],
      reminders: [],
      journalEntries: [journal],
      harvestEntries: [harvest],
      seeds: [],
      photos: [],
      exportedAt: "2026-12-24T12:00:00.000Z",
    });

    expect(backup.unbeddedPlants[0]).toMatchObject({ name: "Basilikum", locationType: "topf" });
    expect(backup.journalEntries[0].plant).toEqual({ unbedded: 0 });
    expect(backup.harvestEntries[0].plant).toEqual({ unbedded: 0 });
  });

  it("exportiert Objekte mit Volumen und Behälter-Referenzen", () => {
    const greenhouse = {
      id: "house",
      gardenId: "garden-1",
      name: "Gewächshaus",
      surface: "erde",
      objectType: "greenhouse",
      volumeLiters: null,
      containerBedId: null,
      containerObjectId: null,
      color: "#7FB3B0",
      layoutX: 2,
      layoutY: 2,
      layoutWidth: 4,
      layoutHeight: 3,
      rotation: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    } as GardenPath;
    const sack = {
      ...greenhouse,
      id: "sack",
      name: "Kräutersack",
      objectType: "plant_sack",
      volumeLiters: 40,
      containerObjectId: "house",
      color: "#A98455",
      layoutX: 3,
      layoutY: 3,
      layoutWidth: 1,
      layoutHeight: 1,
      createdAt: "2026-01-02T00:00:00.000Z",
    } as GardenPath;
    const backup = buildGardenBackup({
      garden,
      beds: [],
      plants: [],
      paths: [sack, greenhouse],
      reminders: [],
      journalEntries: [],
      harvestEntries: [],
      seeds: [],
      photos: [],
      exportedAt: "2026-12-24T12:00:00.000Z",
    });

    expect(backup.paths[0]).toMatchObject({ objectType: "greenhouse", container: null });
    expect(backup.paths[1]).toMatchObject({
      objectType: "plant_sack",
      volumeLiters: 40,
      container: { object: 0 },
      containerBedId: null,
      containerObjectId: null,
    });
  });
});
