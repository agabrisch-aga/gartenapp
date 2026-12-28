import { describe, expect, it } from "vitest";
import {
  bedInputSchema,
  bedUpdateSchema,
  calendarReminderImportSchema,
  gardenElementRestoreSchema,
  gardenLayoutsRequestSchema,
  gardenObjectInputSchema,
  gardenLocationSchema,
  gardenSettingsSchema,
  getGardenLayoutRowsError,
  googleCalendarDisconnectSchema,
  googleCalendarSelectionSchema,
  journalInputSchema,
  journalUpdateSchema,
  pathInputSchema,
  plantInputSchema,
  rainwaterSettingsSchema,
  reminderInputSchema,
  reminderUpdateSchema,
  seedInputSchema,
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
      layoutX: 98,
      layoutY: 0,
      layoutWidth: 4,
      layoutHeight: 2,
      rotation: 90,
    }).success).toBe(true);
    expect(bedInputSchema.safeParse({
      name: "Beet",
      layoutX: 99,
      layoutY: 0,
      layoutWidth: 4,
      layoutHeight: 2,
      rotation: 90,
    }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Beet",
      layoutX: 0,
      layoutY: 798,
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
      layoutX: 98,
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
  it("akzeptiert 2×3, 1×1 und 100×800", () => {
    for (const [layoutWidth, layoutHeight] of [[2, 3], [1, 1], [100, 800]]) {
      expect(bedInputSchema.safeParse({
        name: "Flexibles Beet",
        layoutX: 0,
        layoutY: 0,
        layoutWidth,
        layoutHeight,
      }).success).toBe(true);
    }
  });

  it("lehnt Breiten unter 1 sowie Größen über 100 × 800 ab", () => {
    expect(bedInputSchema.safeParse({
      name: "Zu schmal",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 0,
      layoutHeight: 3,
    }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Zu breit",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 101,
      layoutHeight: 2,
    }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Zu hoch",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 801,
    }).success).toBe(false);
  });

  it("prüft die belegte Fläche freier Größen nach der Drehung", () => {
    expect(bedInputSchema.safeParse({
      name: "Hohe Drehung",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 800,
      rotation: 90,
    }).success).toBe(false);
    expect(bedInputSchema.safeParse({
      name: "Passende Drehung",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 100,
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

  it("begrenzt die Weghöhe auf 800 Felder", () => {
    expect(pathInputSchema.safeParse({
      name: "Weg",
      surface: "kies",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 1,
      layoutHeight: 800,
    }).success).toBe(true);
    expect(pathInputSchema.safeParse({
      name: "Weg",
      surface: "kies",
      layoutX: 0,
      layoutY: 0,
      layoutWidth: 1,
      layoutHeight: 801,
    }).success).toBe(false);
  });

  it("erzwingt den festen Rastermaßstab von 25 cm", () => {
    expect(gardenSettingsSchema.parse({ gridCellSizeCm: null })).toEqual({ gridCellSizeCm: 25 });
    expect(gardenSettingsSchema.parse({})).toEqual({ gridCellSizeCm: 25 });
    expect(gardenSettingsSchema.safeParse({ gridCellSizeCm: 25 }).success).toBe(true);
    expect(gardenSettingsSchema.safeParse({ gridCellSizeCm: 50 }).success).toBe(false);
    expect(gardenSettingsSchema.safeParse({ gridCellSizeCm: 4 }).success).toBe(false);
    expect(gardenSettingsSchema.safeParse({ gridCellSizeCm: 201 }).success).toBe(false);
  });
});

describe("Gartenmaße und variable Rasterdimensionen", () => {
  it("akzeptiert Metermaße mit festen quadratischen Feldern und Rundung", () => {
    expect(gardenSettingsSchema.safeParse({
      gridCellSizeCm: 25,
      gardenWidthM: 12.5,
      gardenLengthM: 10,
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
      gardenWidthM: 25.13,
      gardenLengthM: 7,
    }).success).toBe(false);
    expect(gardenSettingsSchema.safeParse({
      gridCellSizeCm: null,
      gardenWidthM: 6,
      gardenLengthM: 200.13,
    }).success).toBe(false);
  });

  it("prüft vorhandene Layouts gegen die abgeleitete Zeilen- und Spaltenzahl", () => {
    expect(getGardenLayoutRowsError({
      layoutX: 48,
      layoutY: 37,
      layoutWidth: 2,
      layoutHeight: 3,
    }, 40, 50)).toBeNull();
    expect(getGardenLayoutRowsError({
      layoutX: 49,
      layoutY: 0,
      layoutWidth: 2,
      layoutHeight: 3,
    }, 40, 50)).toContain("50 Spalten");
    expect(getGardenLayoutRowsError({
      layoutX: 0,
      layoutY: 38,
      layoutWidth: 2,
      layoutHeight: 3,
    }, 40, 50)).toContain("40 Zeilen");
    expect(getGardenLayoutRowsError({
      layoutX: 0,
      layoutY: 38,
      layoutWidth: 3,
      layoutHeight: 2,
      rotation: 90,
    }, 40, 50)).toContain("40 Zeilen");
  });
});

describe("garden plan editor APIs", () => {
  const layout = { layoutX: 0, layoutY: 0, layoutWidth: 2, layoutHeight: 2 };

  it("validiert gebündelte Layouts und lehnt doppelte Element-IDs ab", () => {
    const assignment = { elementType: "bed", id, layout };
    expect(gardenLayoutsRequestSchema.safeParse({ layouts: [assignment] }).success).toBe(true);
    expect(gardenLayoutsRequestSchema.safeParse({ layouts: [assignment, assignment] }).success).toBe(false);
    expect(gardenLayoutsRequestSchema.safeParse({
      layouts: [{ ...assignment, layout: { ...layout, layoutX: 99 } }],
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

describe("rainwaterSettingsSchema", () => {
  it("setzt den Abflussbeiwert und validiert Dach- und Tankangaben", () => {
    expect(rainwaterSettingsSchema.parse({
      roofAreaM2: 120,
      tankCapacityLiters: 5000,
    })).toEqual({
      roofAreaM2: 120,
      tankCapacityLiters: 5000,
      runoffCoefficient: 0.85,
    });
    expect(rainwaterSettingsSchema.safeParse({ roofAreaM2: 0, tankCapacityLiters: 5000 }).success).toBe(false);
    expect(rainwaterSettingsSchema.safeParse({ roofAreaM2: 120, tankCapacityLiters: 0 }).success).toBe(false);
    expect(rainwaterSettingsSchema.safeParse({ roofAreaM2: 120, tankCapacityLiters: 5000, runoffCoefficient: 1.1 }).success).toBe(false);
  });
});

describe("plantInputSchema", () => {
  it("setzt Standardwerte für eine neue Pflanze", () => {
    const result = plantInputSchema.parse({ name: "Tomate", bedId, planted: "2026-04-01" });

    expect(result.emoji).toBe("🌱");
    expect(result.waterNeeds).toBe("mittel");
    expect(result.status).toBe("gepflanzt");
    expect(result.locationType).toBe("beet");
  });

  it("akzeptiert eine geplante Pflanze", () => {
    expect(plantInputSchema.parse({
      name: "Tomate",
      bedId,
      planted: "2027-04-01",
      status: "geplant",
    }).status).toBe("geplant");
  });

  it("akzeptiert Frühbeet, Topf und Anzucht ohne Beet-ID", () => {
    for (const locationType of ["fruehbeet", "topf", "anzucht"] as const) {
      expect(plantInputSchema.parse({
        name: "Tomate",
        bedId: null,
        locationType,
        planted: "2026-04-01",
      })).toMatchObject({ bedId: null, locationType });
      expect(plantInputSchema.safeParse({
        name: "Tomate",
        bedId,
        locationType,
        planted: "2026-04-01",
      }).success).toBe(false);
    }
    expect(plantInputSchema.safeParse({ name: "Tomate", bedId: null, planted: "2026-04-01" }).success).toBe(false);
  });

  it("lehnt Datumsangaben im falschen Format ab", () => {
    expect(
      plantInputSchema.safeParse({ name: "Tomate", bedId, planted: "01.04.2026" }).success,
    ).toBe(false);
  });

  it("übernimmt optionale Kategorie, Sorte und Saatgut-Referenz", () => {
    expect(plantInputSchema.parse({
      name: "Tomate",
      bedId,
      planted: "2026-04-01",
      category: " Tomate ",
      variety: " Primabella ",
      seedId: id,
    })).toMatchObject({ category: "Tomate", variety: "Primabella", seedId: id });
    expect(plantInputSchema.safeParse({ name: "Tomate", bedId, planted: "2026-04-01", category: "   " }).success).toBe(false);
    expect(plantInputSchema.safeParse({ name: "Tomate", bedId, planted: "2026-04-01", seedId: "keine-uuid" }).success).toBe(false);
  });

  it("übernimmt und begrenzt die optionale Höhenbeschreibung", () => {
    expect(plantInputSchema.parse({
      name: "Tomate",
      bedId,
      planted: "2026-04-01",
      height: " 80–120 cm ",
    })).toMatchObject({ height: "80–120 cm" });
    expect(plantInputSchema.safeParse({
      name: "Tomate",
      bedId,
      planted: "2026-04-01",
      height: "x".repeat(101),
    }).success).toBe(false);
  });

  it("validiert das optionale Ende der Beetbelegung gegen das Pflanzdatum", () => {
    expect(plantInputSchema.parse({
      name: "Tomate",
      bedId,
      planted: "2026-05-01",
      bedUntil: "2026-09-30",
    })).toMatchObject({ planted: "2026-05-01", bedUntil: "2026-09-30" });
    expect(plantInputSchema.parse({ name: "Tomate", bedId, planted: "2026-05-01", bedUntil: null }).bedUntil).toBeNull();
    expect(plantInputSchema.safeParse({
      name: "Tomate",
      bedId,
      planted: "2026-05-01",
      bedUntil: "2026-04-30",
    }).success).toBe(false);
  });
});

describe("seedInputSchema", () => {
  it("akzeptiert Kategorie und Sorte und lehnt leere Kategorien ab", () => {
    expect(seedInputSchema.parse({ name: "Tomate", category: " Tomate ", variety: " Primabella " })).toMatchObject({
      category: "Tomate",
      variety: "Primabella",
      quantity: 1,
    });
    expect(seedInputSchema.safeParse({ name: "Tomate", category: " " }).success).toBe(false);
    expect(seedInputSchema.safeParse({ name: "Tomate", variety: "x".repeat(101) }).success).toBe(false);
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

describe("gardenObjectInputSchema", () => {
  const plantSack = {
    elementType: "object",
    objectType: "plant_sack",
    name: "Kräutersack",
    color: "#A98455",
    volumeLiters: 40,
    containerBedId: bedId,
    containerObjectId: null,
    layoutX: 1,
    layoutY: 1,
    layoutWidth: 1,
    layoutHeight: 1,
    rotation: 0,
  };

  it("akzeptiert Liter-Objekte und optionale Behälter", () => {
    expect(gardenObjectInputSchema.parse(plantSack)).toMatchObject({
      objectType: "plant_sack",
      volumeLiters: 40,
      containerBedId: bedId,
    });
    expect(gardenObjectInputSchema.safeParse({ ...plantSack, volumeLiters: null }).success).toBe(false);
  });

  it("lehnt unpassende Volumen- und Behälterkombinationen ab", () => {
    expect(gardenObjectInputSchema.safeParse({
      ...plantSack,
      objectType: "greenhouse",
      containerBedId: null,
      volumeLiters: 100,
    }).success).toBe(false);
    expect(gardenObjectInputSchema.safeParse({ ...plantSack, containerObjectId: id }).success).toBe(false);
    expect(gardenObjectInputSchema.safeParse({ ...plantSack, objectType: "pot" }).success).toBe(false);
  });
});

describe("journalInputSchema", () => {
  it("akzeptiert Einträge ohne verknüpfte Pflanze", () => {
    const result = journalInputSchema.parse({
      plantId: null,
      seedId: null,
      date: "2026-04-03",
      title: "Aussaat",
      content: "Tomaten gesät",
      mood: null,
    });

    expect(result.plantId).toBeNull();
    expect(result.seedId).toBeNull();
  });

  it("akzeptiert Saatgut als Tagebuch-Verknüpfung", () => {
    const seedId = "123e4567-e89b-42d3-a456-426614174002";
    const result = journalInputSchema.parse({
      plantId: null,
      seedId,
      date: "2026-04-03",
      title: "Aussaat",
      content: "Tomaten gesät",
      mood: null,
    });

    expect(result.seedId).toBe(seedId);
    expect(journalInputSchema.safeParse({ ...result, seedId: "keine-uuid" }).success).toBe(false);
  });

  it("akzeptiert Erfahrungen ohne Datum und Titel und normalisiert Tags", () => {
    const result = journalInputSchema.parse({
      date: "",
      title: "",
      content: "Habanero keimt langsam",
      entryType: "erfahrung",
      tags: [" #Keimung ", "keimung", "Schärfe"],
    });

    expect(result).toMatchObject({
      date: null,
      title: null,
      entryType: "erfahrung",
      tags: ["Keimung", "Schärfe"],
    });
    expect(journalInputSchema.parse({ content: "Kurze Notiz" })).toMatchObject({ entryType: "notiz", tags: [] });
  });

  it("begrenzt Tags und lehnt ungültige Eintragstypen ab", () => {
    expect(journalInputSchema.safeParse({
      content: "Zu viele Tags",
      tags: Array.from({ length: 9 }, (_, index) => `tag-${index}`),
    }).success).toBe(false);
    expect(journalInputSchema.safeParse({ content: "Unbekannt", entryType: "unknown" }).success).toBe(false);
  });

  it("lässt partielle Updates ohne Standards und unveränderte Felder zu", () => {
    expect(journalUpdateSchema.parse({ id })).toEqual({ id });
    expect(journalUpdateSchema.parse({ id, date: "", title: "", tags: ["#Topf"] })).toEqual({
      id,
      date: null,
      title: null,
      tags: ["Topf"],
    });
  });
});

describe("Google Calendar Validierung", () => {
  it("validiert die Kalender auswahl und den Standard beim Trennen", () => {
    expect(googleCalendarSelectionSchema.parse({ calendarId: "  calendar-1  " })).toEqual({ calendarId: "calendar-1" });
    expect(googleCalendarSelectionSchema.safeParse({ calendarId: "" }).success).toBe(false);
    expect(googleCalendarDisconnectSchema.parse({})).toEqual({ deleteEvents: false });
    expect(googleCalendarDisconnectSchema.parse({ deleteEvents: true })).toEqual({ deleteEvents: true });
  });
});
