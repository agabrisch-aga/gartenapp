import { describe, expect, it } from "vitest";
import { readBedLayout } from "./bed-layout";
import {
  createBackupPreview,
  gardenBackupSchema,
  getBackupPlantKey,
  getBackupSeedKey,
  normalizeGardenBackup,
  type ExistingBackupData,
  type GardenBackup,
} from "./garden-backup";

function validBackup(): GardenBackup {
  return gardenBackupSchema.parse({
    format: "gartenapp-backup",
    version: 1,
    exportedAt: "2026-12-24T12:00:00.000Z",
    garden: {
      name: "Testgarten",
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
      name: "Tomatenbeet",
      color: "#059669",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 3,
      rotation: 0,
      sunExposure: "sonnig",
      soilMoisture: "normal",
      soilType: "lehmig",
      plants: [{
        name: "Tomate",
        emoji: "🍅",
        planted: "2026-04-01",
        bedUntil: "2026-10-15",
        harvestStart: "2026-07-01",
        harvestEnd: "2026-09-30",
        waterNeeds: "hoch",
        status: "wachsend",
        sunNeed: "sonnig",
        height: "80–120 cm",
        spacing: "50 cm",
        companion: "Basilikum",
        category: "Tomate",
        variety: "Primabella",
        seed: 0,
      }],
    }],
    paths: [{
      name: "Hauptweg",
      surface: "kies",
      layoutX: 3,
      layoutY: 0,
      layoutWidth: 1,
      layoutHeight: 2,
    }],
    reminders: [{ title: "Gießen", date: "2026-06-01", type: "giessen", done: false, priority: "normal" }],
    journalEntries: [{ plant: { bed: 0, plant: 0 }, date: "2026-06-02", title: "Wachstum", content: "Neuer Trieb", mood: "zufrieden" }],
    harvestEntries: [{ plant: { bed: 0, plant: 0 }, date: "2026-07-01", quantity: 1.5, notes: "Erste Ernte" }],
    seeds: [{ name: "Tomate", category: "Tomate", variety: "Primabella", quantity: 5, expiry: null, location: "Kühlschrank" }],
    photos: [{ plant: { bed: 0, plant: 0 }, date: "2026-06-02", note: "Blattwerk", createdAt: "2026-06-02T10:00:00.000Z" }],
  });
}

function emptyExisting(): ExistingBackupData {
  return {
    garden: {
      gridCellSizeCm: 25,
      gridColumns: 12,
      gridRows: 100,
      gardenWidthM: null,
      gardenLengthM: null,
      locationLabel: null,
      locationLat: null,
      locationLon: null,
    },
    beds: [],
    unbeddedPlants: [],
    paths: [],
    reminders: [],
    journalEntries: [],
    harvestEntries: [],
    seeds: [],
    layouts: [],
  };
}

function identicalExisting(backup: GardenBackup): ExistingBackupData {
  return {
    garden: {
      gridCellSizeCm: backup.garden.gridCellSizeCm,
      gridColumns: backup.garden.gridColumns,
      gridRows: backup.garden.gridRows,
      gardenWidthM: backup.garden.gardenWidthM ?? null,
      gardenLengthM: backup.garden.gardenLengthM ?? null,
      locationLabel: backup.garden.locationLabel,
      locationLat: backup.garden.locationLat,
      locationLon: backup.garden.locationLon,
      rainwaterRoofAreaM2: backup.garden.rainwaterRoofAreaM2 ?? null,
      rainwaterTankCapacityLiters: backup.garden.rainwaterTankCapacityLiters ?? null,
      rainwaterRunoffCoefficient: backup.garden.rainwaterRunoffCoefficient ?? null,
    },
    beds: backup.beds.map((bed, bedIndex) => ({
      id: `bed-${bedIndex}`,
      name: bed.name,
      plants: bed.plants.map((plant, plantIndex) => ({ id: `plant-${bedIndex}-${plantIndex}`, name: plant.name, planted: plant.planted, category: plant.category, variety: plant.variety })),
    })),
    unbeddedPlants: backup.unbeddedPlants.map((plant, plantIndex) => ({
      id: `unbedded-${plantIndex}`,
      name: plant.name,
      planted: plant.planted,
      category: plant.category,
      variety: plant.variety,
      locationType: plant.locationType,
    })),
    paths: backup.paths.map((path, index) => ({ id: `path-${index}`, name: path.name })),
    reminders: backup.reminders.map((item) => ({ title: item.title, date: item.date, type: item.type })),
    journalEntries: backup.journalEntries.map((entry) => ({
      date: entry.date ?? null,
      title: entry.title ?? null,
      content: entry.content,
      plantKey: getBackupPlantKey(backup, entry.plant),
      seedKey: getBackupSeedKey(backup, entry.seed),
      entryType: entry.entryType,
      tags: entry.tags,
    })),
    harvestEntries: backup.harvestEntries.map((entry) => ({
      date: entry.date,
      quantity: entry.quantity,
      notes: entry.notes,
      plantKey: getBackupPlantKey(backup, entry.plant),
    })),
    seeds: backup.seeds.map((seed) => ({ name: seed.name, expiry: seed.expiry ?? null, location: seed.location ?? null, category: seed.category, variety: seed.variety })),
    layouts: [...backup.beds, ...backup.paths].flatMap((item) => {
      const layout = readBedLayout(item);
      return layout ? [layout] : [];
    }),
  };
}

describe("garden backup schema", () => {
  it("akzeptiert ein vollständiges Backup und entfernt Bilddaten", () => {
    const backup = validBackup() as GardenBackup & { photos: Array<Record<string, unknown>> };
    backup.photos[0].url = "data:image/png;base64,geheim";
    const parsed = gardenBackupSchema.parse(backup);

    expect(parsed.format).toBe("gartenapp-backup");
    expect(parsed.garden.rainwaterRoofAreaM2).toBe(120);
    expect(parsed.beds[0].plants[0].height).toBe("80–120 cm");
    expect(parsed.photos[0]).not.toHaveProperty("url");
    expect(JSON.stringify(parsed)).not.toContain("data:image");
  });

  it("akzeptiert ältere Backups ohne Höhenbeschreibung", () => {
    const legacy = validBackup();
    delete legacy.beds[0].plants[0].height;

    const parsed = gardenBackupSchema.parse(legacy);
    expect(parsed.beds[0].plants[0].height).toBeUndefined();
  });

  it("akzeptiert ältere Backups ohne Regenwasser-Einstellungen und lehnt unvollständige Angaben ab", () => {
    const legacy = validBackup();
    delete legacy.garden.rainwaterRoofAreaM2;
    delete legacy.garden.rainwaterTankCapacityLiters;
    delete legacy.garden.rainwaterRunoffCoefficient;
    expect(gardenBackupSchema.parse(legacy).garden.rainwaterRoofAreaM2).toBeUndefined();

    const incomplete = validBackup();
    delete incomplete.garden.rainwaterTankCapacityLiters;
    delete incomplete.garden.rainwaterRunoffCoefficient;
    expect(gardenBackupSchema.safeParse(incomplete).success).toBe(false);
  });

  it("akzeptiert undatierte Erfahrungen und ergänzt Standards für ältere Einträge", () => {
    const backup = validBackup();
    expect(backup.journalEntries[0]).toMatchObject({ entryType: "notiz", tags: [] });

    backup.journalEntries[0] = {
      plant: null,
      seed: null,
      date: null,
      title: null,
      content: "Habanero keimt langsam",
      mood: null,
      entryType: "erfahrung",
      tags: [" #Keimung ", "keimung", "Schärfe"],
    };
    const parsed = gardenBackupSchema.parse(backup);
    expect(parsed.journalEntries[0]).toMatchObject({
      date: null,
      title: null,
      entryType: "erfahrung",
      tags: ["Keimung", "Schärfe"],
    });
  });

  it("lehnt doppelte Namen und ungültige Referenzen ab", () => {
    const duplicate = validBackup();
    duplicate.beds.push(duplicate.beds[0]);
    expect(gardenBackupSchema.safeParse(duplicate).success).toBe(false);

    const invalidRef = validBackup();
    invalidRef.harvestEntries[0].plant = { bed: 9, plant: 9 };
    expect(gardenBackupSchema.safeParse(invalidRef).success).toBe(false);

    const invalidSeedRef = validBackup();
    invalidSeedRef.beds[0].plants[0].seed = 9;
    const result = gardenBackupSchema.safeParse(invalidSeedRef);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message === "Die Saatgut-Referenz ist ungültig.")).toBe(true);
    }

    const invalidJournalSeedRef = validBackup();
    invalidJournalSeedRef.journalEntries[0].seed = 9;
    expect(gardenBackupSchema.safeParse(invalidJournalSeedRef).success).toBe(false);
  });
});

describe("backup grid normalization", () => {
  it("lässt aktuelle Backups unverändert", () => {
    const backup = validBackup();
    expect(normalizeGardenBackup(backup)).toBe(backup);
  });

  it("rechnet legacy Layouts proportional in das 25-cm-Raster um", () => {
    const legacy = validBackup();
    delete legacy.garden.gridColumns;
    delete legacy.garden.gridRows;

    const normalized = normalizeGardenBackup(legacy);
    expect(normalized.garden).toMatchObject({ gridCellSizeCm: 25, gridColumns: 24, gridRows: 48 });
    expect(normalized.beds[0]).toMatchObject({ layoutX: 0, layoutY: 0, layoutWidth: 4, layoutHeight: 6 });
    expect(normalized.paths[0]).toMatchObject({ layoutX: 6, layoutY: 0, layoutWidth: 2, layoutHeight: 4 });
    expect(normalizeGardenBackup(normalized)).toBe(normalized);
  });

  it("lehnt positionierte legacy Layouts ohne bekannten alten Maßstab ab", () => {
    const legacy = validBackup();
    delete legacy.garden.gridColumns;
    delete legacy.garden.gridRows;
    legacy.garden.gridCellSizeCm = null;
    legacy.garden.gardenWidthM = null;
    legacy.garden.gardenLengthM = null;

    expect(() => normalizeGardenBackup(legacy)).toThrow("bisherige Zellengröße");
  });
});

describe("backup preview", () => {
  it("plant alle fehlenden Einträge in einen leeren Garten", () => {
    const preview = createBackupPreview(validBackup(), emptyExisting(), 48, 24);

    expect(preview.insert).toEqual({ beds: 1, paths: 1, plants: 1, reminders: 1, journalEntries: 1, harvestEntries: 1, seeds: 1, photos: 0 });
    expect(preview.duplicates.photos).toBe(1);
    expect(preview.photosSkipped).toBe(1);
    expect(preview.collisions).toEqual([]);
    expect(preview.settingsChanged).toBe(true);
  });

  it("erkennt einen identischen Bestand als vollständig doppelt", () => {
    const backup = validBackup();
    const preview = createBackupPreview(backup, identicalExisting(backup), 48, 24);

    expect(preview.insert).toEqual({ beds: 0, paths: 0, plants: 0, reminders: 0, journalEntries: 0, harvestEntries: 0, seeds: 0, photos: 0 });
    expect(preview.duplicates).toEqual({ beds: 1, paths: 1, plants: 1, reminders: 1, journalEntries: 1, harvestEntries: 1, seeds: 1, photos: 1 });
    expect(preview.settingsChanged).toBe(false);
    expect(preview.collisions).toEqual([]);
  });

  it("meldet Layout-Kollisionen und mehrdeutige Namen", () => {
    const backup = validBackup();
    const collision = emptyExisting();
    collision.layouts = [readBedLayout(backup.beds[0])!];
    expect(createBackupPreview(backup, collision, 48, 24).collisions.length).toBeGreaterThan(0);

    const ambiguous = emptyExisting();
    ambiguous.beds = [
      { id: "one", name: "Tomatenbeet", plants: [] },
      { id: "two", name: "tomatenbeet", plants: [] },
    ];
    expect(createBackupPreview(backup, ambiguous, 48, 24).ambiguousNames).toEqual(["Tomatenbeet"]);

    const ambiguousPlants = identicalExisting(backup);
    ambiguousPlants.beds[0].plants.push({ id: "duplicate", name: "Tomate", planted: "2026-04-01", category: "Tomate", variety: "Primabella" });
    expect(createBackupPreview(backup, ambiguousPlants, 48, 24).ambiguousNames).toContain("Tomatenbeet / Tomate (2026-04-01)");
  });

  it("berücksichtigt die Ziel-Zeilengrenze", () => {
    const preview = createBackupPreview(validBackup(), emptyExisting(), 2, 24);
    expect(preview.collisions.join(" ")).toContain("2 Zeilen");
  });

  it("unterscheidet Backup-Pflanzen und Saatgut anhand ihrer Sorte", () => {
    const existing = identicalExisting(validBackup());
    const different = validBackup();
    different.beds[0].plants[0].variety = "Golden Queen";
    different.seeds[0].variety = "Golden Queen";

    const preview = createBackupPreview(different, existing, 48, 24);
    expect(preview.insert.plants).toBe(1);
    expect(preview.insert.seeds).toBe(1);
    expect(preview.duplicates.plants).toBe(0);
    expect(preview.duplicates.seeds).toBe(0);
  });

  it("unterscheidet Tagebucheinträge mit gleichem Titel aber unterschiedlichem Inhalt", () => {
    const backup = validBackup();
    const existing = identicalExisting(backup);
    const different = validBackup();
    different.journalEntries[0].content = "Ein anderer Beobachtungstext";

    const preview = createBackupPreview(different, existing, 48, 24);
    expect(preview.insert.journalEntries).toBe(1);
    expect(preview.duplicates.journalEntries).toBe(0);
  });

  it("berücksichtigt Tagebuchtyp und Tags bei der Duplikatprüfung", () => {
    const backup = validBackup();
    backup.journalEntries[0].tags = ["Keimung", "Schärfe"];
    const existing = identicalExisting(backup);
    const different = validBackup();
    different.journalEntries[0].tags = ["Topf"];
    expect(createBackupPreview(different, existing, 48, 24).insert.journalEntries).toBe(1);

    const reordered = validBackup();
    reordered.journalEntries[0].tags = ["Schärfe", "Keimung"];
    expect(createBackupPreview(reordered, existing, 48, 24).duplicates.journalEntries).toBe(1);
  });

  it("unterscheidet Tagebuch-Verknüpfungen mit Pflanze und Saatgut", () => {
    const backup = validBackup();
    backup.journalEntries[0].plant = null;
    backup.journalEntries[0].seed = 0;
    const existing = identicalExisting(backup);
    const different = validBackup();

    const preview = createBackupPreview(different, existing, 48, 24);
    expect(preview.insert.journalEntries).toBe(1);
    expect(preview.duplicates.journalEntries).toBe(0);
  });

  it("berücksichtigt Pflanzen ohne Beet und ihre Tagebuch-Referenzen", () => {
    const backup = validBackup();
    backup.unbeddedPlants.push({
      name: "Basilikum",
      emoji: "🌿",
      planted: "2026-04-01",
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

    const inserted = createBackupPreview(backup, emptyExisting(), 48, 24);
    expect(inserted.insert.plants).toBe(2);
    expect(inserted.insert.journalEntries).toBe(2);
    expect(getBackupPlantKey(backup, { unbedded: 0 })).toContain("topf");

    const duplicated = createBackupPreview(backup, identicalExisting(backup), 48, 24);
    expect(duplicated.insert.plants).toBe(0);
    expect(duplicated.duplicates.plants).toBe(2);
    expect(duplicated.duplicates.journalEntries).toBe(2);
  });
});
