import { describe, expect, it } from "vitest";
import {
  bedInputSchema,
  bedUpdateSchema,
  calendarReminderImportSchema,
  gardenElementRestoreSchema,
  gardenLayoutsRequestSchema,
  gardenLocationSchema,
  gardenSettingsSchema,
  getGardenLayoutRowsError,
  journalInputSchema,
  pathInputSchema,
  plantInputSchema,
  reminderInputSchema,
  reminderUpdateSchema,
} from "./validations";

const bedId = "123e4567-e89b-42d3-a456-426614174000";
const id = "123e4567-e89b-42d3-a456-426614174001";

describe("bedInputSchema", () => {
  it("entfernt Leerzeichen und setzt die Standardfarbe", () => {
    expect(bedInputSchema.parse({ name: "  Tomatenbeet  " })).toEqual({
      name: "Tomatenbeet",
      color: "#059669",
    });
  });

  it("lehnt ungültige Farben ab", () => {
    expect(bedInputSchema.safeParse({ name: "Beet", color: "green" }).success).toBe(false);
  });

  it("akzeptiert eine vollständige Position und Größe", () => {
    expect(bedInputSchema.parse({
      name: "Beet",
      layoutX: 2,
      layoutY: 1,
      layoutWidth: 4,
      layoutHeight: 2,
    })).toMatchObject({
      layoutX: 2,
      layoutY: 1,
      layoutWidth: 4,
      layoutHeight: 2,
    });
  });

  it("validiert die belegte Fläche gedrehter Beete", () => {
    expect(bedInputSchema.safeParse({
      name: "Beet",
      layoutX: 10,
      layoutY: 0,
      layoutWidth: 4,
      layoutHeight: 2,
      rotation: 90,
    }).success).toBe(true);
    expect(bedInputSchema.safeParse({
      name: "Beet",
      layoutX: 11,
      layoutY: 0,
      layoutWidth: 4,
      layoutHeight: 2,
      rotation: 90,
    }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Beet",
      layoutX: 0,
      layoutY: 98,
      layoutWidth: 4,
      layoutHeight: 2,
      rotation: 90,
    }).success).toBe(false);
  });

  it("lehnt ungültige oder unvollständige Drehungen ab", () => {
    expect(bedInputSchema.safeParse({ name: "Beet", rotation: 45 }).success).toBe(false);
    expect(bedInputSchema.safeParse({ name: "Beet", rotation: 90 }).success).toBe(false);
    expect(bedUpdateSchema.safeParse({ id, rotation: 90 }).success).toBe(false);
  });

  it("lehnt unvollständige oder herausragende Layouts ab", () => {
    expect(bedInputSchema.safeParse({ name: "Beet", layoutX: 1 }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Beet",
      layoutX: 10,
      layoutY: 0,
      layoutWidth: 4,
      layoutHeight: 2,
    }).success).toBe(false);
  });

  it("erlaubt leere Layout-Werte für die automatische Anordnung", () => {
    expect(bedInputSchema.parse({
      name: "Beet",
      layoutX: null,
      layoutY: null,
      layoutWidth: null,
      layoutHeight: null,
    })).toMatchObject({
      layoutX: null,
      layoutY: null,
      layoutWidth: null,
      layoutHeight: null,
    });
  });
});

describe("freie Beetgrößen", () => {
  it("akzeptiert 2×3, 1×1 und 12×100", () => {
    for (const [layoutWidth, layoutHeight] of [[2, 3], [1, 1], [12, 100]]) {
      expect(bedInputSchema.safeParse({
        name: "Flexibles Beet",
        layoutX: 0,
        layoutY: 0,
        layoutWidth,
        layoutHeight,
      }).success).toBe(true);
    }
  });

  it("lehnt Breiten unter 1 und Höhen über 100 ab", () => {
    expect(bedInputSchema.safeParse({
      name: "Zu schmal",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 0,
      layoutHeight: 3,
    }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Zu hoch",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 101,
    }).success).toBe(false);
  });

  it("prüft die belegte Fläche freier Größen nach der Drehung", () => {
    expect(bedInputSchema.safeParse({
      name: "Hohe Drehung",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 100,
      rotation: 90,
    }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Passende Drehung",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 12,
      layoutHeight: 2,
      rotation: 90,
    }).success).toBe(true);
  });
});

describe("bedUpdateSchema", () => {
  it("erlaubt Namensänderungen ohne Layout-Angaben", () => {
    expect(bedUpdateSchema.parse({ id, name: "Neuer Name" })).toEqual({ id, name: "Neuer Name" });
  });

  it("lehnt partielle Null-Werte ab und akzeptiert ein vollständiges Zurücksetzen", () => {
    expect(bedUpdateSchema.safeParse({ id, layoutX: null }).success).toBe(false);
    expect(bedUpdateSchema.safeParse({
      id,
      layoutX: null,
      layoutY: null,
      layoutWidth: null,
      layoutHeight: null,
    }).success).toBe(true);
  });
});

describe("pathInputSchema und gardenSettingsSchema", () => {
  it("akzeptiert schmale Wege und lehnt ungültige Layouts ab", () => {
    expect(pathInputSchema.safeParse({
      name: "Weg",
      surface: "kies",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 1,
      layoutHeight: 4,
    }).success).toBe(true);
    expect(pathInputSchema.safeParse({
      name: "Weg",
      surface: "kies",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 0,
      layoutHeight: 4,
    }).success).toBe(false);
    expect(pathInputSchema.safeParse({ name: "Weg", surface: "kies", layoutX: null }).success).toBe(false);
  });

  it("behält die maximale Weghöhe von 12 Feldern", () => {
    expect(pathInputSchema.safeParse({
      name: "Weg",
      surface: "kies",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 1,
      layoutHeight: 12,
    }).success).toBe(true);
    expect(pathInputSchema.safeParse({
      name: "Weg",
      surface: "kies",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 1,
      layoutHeight: 13,
    }).success).toBe(false);
  });

  it("validiert den optionalen Rastermaßstab", () => {
    expect(gardenSettingsSchema.parse({ gridCellSizeCm: null })).toEqual({ gridCellSizeCm: null });
    expect(gardenSettingsSchema.safeParse({ gridCellSizeCm: 25 }).success).toBe(true);
    expect(gardenSettingsSchema.safeParse({ gridCellSizeCm: 4 }).success).toBe(false);
    expect(gardenSettingsSchema.safeParse({ gridCellSizeCm: 201 }).success).toBe(false);
  });
});

describe("Gartenmaße und variable Rasterzeilen", () => {
  it("akzeptiert Metermaße mit quadratischen Feldern und Rundung", () => {
    expect(gardenSettingsSchema.safeParse({
      gridCellSizeCm: 25,
      gardenWidthM: 6,
      gardenLengthM: 12,
    }).success).toBe(true);
    expect(gardenSettingsSchema.safeParse({
      gridCellSizeCm: null,
      gardenWidthM: 5,
      gardenLengthM: 7,
    }).success).toBe(true);
  });

  it("lehnt unvollständige oder nicht darstellbare Gartenmaße ab", () => {
    expect(gardenSettingsSchema.safeParse({
      gridCellSizeCm: null,
      gardenWidthM: 6,
      gardenLengthM: null,
    }).success).toBe(false);
    expect(gardenSettingsSchema.safeParse({
      gridCellSizeCm: null,
      gardenWidthM: 0.5,
      gardenLengthM: 7,
    }).success).toBe(false);
    expect(gardenSettingsSchema.safeParse({
      gridCellSizeCm: null,
      gardenWidthM: 6,
      gardenLengthM: 1000,
    }).success).toBe(false);
  });

  it("prüft vorhandene Layouts gegen die abgeleitete Zeilenzahl", () => {
    expect(getGardenLayoutRowsError({
      layoutX: 0,
      layoutY: 21,
      layoutWidth: 2,
      layoutHeight: 3,
    }, 24)).toBeNull();
    expect(getGardenLayoutRowsError({
      layoutX: 0,
      layoutY: 22,
      layoutWidth: 2,
      layoutHeight: 3,
    }, 24)).toContain("24 Zeilen");
    expect(getGardenLayoutRowsError({
      layoutX: 0,
      layoutY: 22,
      layoutWidth: 3,
      layoutHeight: 2,
      rotation: 90,
    }, 24)).toContain("24 Zeilen");
  });
});

describe("garden plan editor APIs", () => {
  const layout = { layoutX: 0, layoutY: 0, layoutWidth: 2, layoutHeight: 2 };

  it("validiert gebündelte Layouts und lehnt doppelte Element-IDs ab", () => {
    const assignment = { elementType: "bed", id, layout };
    expect(gardenLayoutsRequestSchema.safeParse({ layouts: [assignment] }).success).toBe(true);
    expect(gardenLayoutsRequestSchema.safeParse({ layouts: [assignment, assignment] }).success).toBe(false);
    expect(gardenLayoutsRequestSchema.safeParse({
      layouts: [{ ...assignment, layout: { ...layout, layoutX: 11 } }],
    }).success).toBe(false);
  });

  it("validiert Restore-Snapshots einschließlich Pflanzenreferenz", () => {
    const snapshot = {
      elementType: "bed",
      element: { id, name: "Beet", color: "#059669", ...layout },
      plants: [{
        id: bedId,
        name: "Tomate",
        bedId: id,
        planted: "2026-04-01",
      }],
    };
    const parsed = gardenElementRestoreSchema.parse({
      ...snapshot,
      element: { ...snapshot.element, gardenId: "garden-1", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
      plants: snapshot.plants.map((plant) => ({ ...plant, gardenId: "garden-1", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" })),
    });
    expect(parsed.elementType).toBe("bed");
    expect(gardenElementRestoreSchema.safeParse({
      ...snapshot,
      plants: [{ ...snapshot.plants[0], bedId }],
    }).success).toBe(false);
    expect(gardenElementRestoreSchema.safeParse({
      ...snapshot,
      element: { ...snapshot.element, layoutX: null },
    }).success).toBe(false);
    expect(gardenElementRestoreSchema.safeParse({
      ...snapshot,
      plants: [snapshot.plants[0], snapshot.plants[0]],
    }).success).toBe(false);
    expect(gardenElementRestoreSchema.safeParse({
      elementType: "path",
      element: { id, name: "Weg", surface: "kies", ...layout },
    }).success).toBe(true);
  });
});

describe("gardenLocationSchema", () => {
  it("akzeptiert einen vollständigen oder entfernten Standort", () => {
    expect(gardenLocationSchema.parse({
      locationLabel: " Karlsruhe ",
      locationLat: 49.0069,
      locationLon: 8.4037,
    })).toEqual({ locationLabel: "Karlsruhe", locationLat: 49.0069, locationLon: 8.4037 });
    expect(gardenLocationSchema.parse({
      locationLabel: null,
      locationLat: null,
      locationLon: null,
    })).toEqual({ locationLabel: null, locationLat: null, locationLon: null });
  });

  it("lehnt unvollständige oder ungültige Koordinaten ab", () => {
    expect(gardenLocationSchema.safeParse({
      locationLabel: "Karlsruhe",
      locationLat: null,
      locationLon: null,
    }).success).toBe(false);
    expect(gardenLocationSchema.safeParse({
      locationLabel: "Ungültig",
      locationLat: 91,
      locationLon: 8,
    }).success).toBe(false);
  });
});

describe("plantInputSchema", () => {
  it("setzt Standardwerte für eine neue Pflanze", () => {
    const result = plantInputSchema.parse({ name: "Tomate", bedId, planted: "2026-04-01" });

    expect(result.emoji).toBe("🌱");
    expect(result.waterNeeds).toBe("mittel");
    expect(result.status).toBe("gepflanzt");
  });

  it("lehnt Datumsangaben im falschen Format ab", () => {
    expect(
      plantInputSchema.safeParse({ name: "Tomate", bedId, planted: "01.04.2026" }).success,
    ).toBe(false);
  });
});

describe("reminderInputSchema", () => {
  it("setzt Standardwerte für neue Erinnerungen", () => {
    const result = reminderInputSchema.parse({
      title: "Tomaten gießen",
      date: "2026-04-02",
      type: "giessen",
    });

    expect(result.done).toBe(false);
    expect(result.priority).toBe("normal");
  });

  it("akzeptiert partielle Updates", () => {
    expect(reminderUpdateSchema.parse({ id, done: true })).toEqual({ id, done: true });
  });

  it("begrenzt den Kalenderimport auf ausgewählte Erinnerungen", () => {
    expect(calendarReminderImportSchema.safeParse({ items: [] }).success).toBe(false);
    expect(calendarReminderImportSchema.parse({
      items: [{ title: "Tomate säen", date: "2026-05-01", type: "samen" }],
    }).items[0]).toMatchObject({ done: false, priority: "normal" });
  });
});

describe("journalInputSchema", () => {
  it("akzeptiert Einträge ohne verknüpfte Pflanze", () => {
    const result = journalInputSchema.parse({
      plantId: null,
      date: "2026-04-03",
      title: "Aussaat",
      content: "Tomaten gesät",
      mood: null,
    });

    expect(result.plantId).toBeNull();
  });
});
