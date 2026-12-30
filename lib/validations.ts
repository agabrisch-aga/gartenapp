import { z } from "zod";
import {
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  MAX_GRID_COLUMNS,
  MAX_GRID_ROWS,
  BED_MAX_HEIGHT,
  BED_MIN_WIDTH,
  PATH_MAX_HEIGHT,
  PATH_MIN_WIDTH,
  getLayoutFootprint,
  getLayoutSize,
  isBedLayout,
  type BedLayout,
  type BedLayoutValues,
} from "./bed-layout";
import { GRID_CELL_SIZE_CM, getGardenGrid } from "./garden-grid";
import { PLANT_LOCATION_TYPES } from "./plant-locations";
import { JOURNAL_ENTRY_TYPES, normalizeJournalTags } from "./journal-entries";
import { GARDEN_OBJECT_TYPES, requiresGardenObjectVolume } from "./garden-objects";

export const idSchema = z.string().uuid("Ungültige ID.");
export const idRequestSchema = z.object({ id: idSchema });

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Datum muss im Format JJJJ-MM-TT sein.");
const optionalDateSchema = dateSchema.optional().nullable();
const optionalTextSchema = z.string().trim().max(100).optional().nullable();
const categorySchema = z.string().trim().min(1, "Kategorie darf nicht leer sein.").max(100, "Kategorie ist zu lang.").optional().nullable();
const varietySchema = z.string().trim().max(100, "Sorte ist zu lang.").optional().nullable();

const bedShape = {
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Farbe muss ein Hex-Wert sein."),
  sunExposure: z.enum(["sonnig", "halbschattig", "schattig"]).optional().nullable(),
  soilMoisture: z.enum(["trocken", "normal", "feucht", "nass"]).optional().nullable(),
  soilType: optionalTextSchema,
  wateringEnabled: z.boolean().optional(),
};
const bedSchema = z.object(bedShape);

function layoutShape(minimumWidth: number, maximumHeight: number) {
  return {
    layoutX: z.number().int().min(0).max(MAX_GRID_COLUMNS - 1).optional().nullable(),
    layoutY: z.number().int().min(0).max(MAX_GRID_ROWS - 1).optional().nullable(),
    layoutWidth: z.number().int().min(minimumWidth).max(MAX_GRID_COLUMNS).optional().nullable(),
    layoutHeight: z.number().int().min(1).max(maximumHeight).optional().nullable(),
  };
}

const bedLayoutShape = {
  ...layoutShape(BED_MIN_WIDTH, BED_MAX_HEIGHT),
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
};

function validateBedLayout(data: Partial<Record<keyof BedLayout, number | null>>, context: z.RefinementCtx) {
  const values = [data.layoutX, data.layoutY, data.layoutWidth, data.layoutHeight];
  const allUndefined = values.every((value) => value === undefined);
  const allNull = values.every((value) => value === null);
  const allNumbers = values.every((value) => typeof value === "number");
  const hasRotation = data.rotation !== undefined && data.rotation !== null;
  if (hasRotation && !allNumbers) {
    context.addIssue({
      code: "custom",
      message: "Die Drehung erfordert eine vollständige Position und Größe.",
      path: ["rotation"],
    });
    return;
  }
  if (allUndefined || allNull) {
    return;
  }
  if (!allNumbers) {
    context.addIssue({
      code: "custom",
      message: "Position und Größe müssen gemeinsam angegeben oder vollständig entfernt werden.",
      path: ["layoutX"],
    });
    return;
  }

  const [x, y, width, height] = values as [number, number, number, number];
  const size = getLayoutSize({ layoutX: x, layoutY: y, layoutWidth: width, layoutHeight: height, rotation: data.rotation ?? 0 });
  if (x + size.width > MAX_GRID_COLUMNS) {
    context.addIssue({
      code: "custom",
      message: "Das Element ragt rechts über das Raster hinaus.",
      path: ["layoutWidth"],
    });
  }
  if (y + size.height > MAX_GRID_ROWS) {
    context.addIssue({
      code: "custom",
      message: "Das Element ragt unten über das Raster hinaus.",
      path: ["layoutHeight"],
    });
  }
}

export const bedInputSchema = bedSchema.extend({
  color: bedShape.color.default("#059669"),
  ...bedLayoutShape,
}).superRefine(validateBedLayout);

export const bedUpdateSchema = bedSchema.partial().extend({
  id: idSchema,
  ...bedLayoutShape,
}).superRefine(validateBedLayout);

const pathShape = {
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  surface: z.enum(["erde", "kies", "rasen", "pflaster"]),
};

export const pathInputSchema = z.object({
  ...pathShape,
  ...layoutShape(PATH_MIN_WIDTH, PATH_MAX_HEIGHT),
}).superRefine(validateBedLayout);

export const pathUpdateSchema = z.object({
  ...pathShape,
  ...layoutShape(PATH_MIN_WIDTH, PATH_MAX_HEIGHT),
}).partial().extend({ id: idSchema }).superRefine(validateBedLayout);

const gardenObjectShape = {
  objectType: z.enum(GARDEN_OBJECT_TYPES),
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Farbe muss ein Hex-Wert sein."),
  volumeLiters: z.number().finite().positive("Das Volumen muss größer als 0 sein.").max(1000000, "Das Volumen ist zu groß.").optional().nullable(),
  containerBedId: z.string().uuid("Ungültige Beet-ID.").optional().nullable(),
  containerObjectId: z.string().uuid("Ungültige Gewächshaus-ID.").optional().nullable(),
  ...bedLayoutShape,
};

function validateGardenObject(
  data: BedLayoutValues & {
    objectType: string;
    volumeLiters?: number | null;
    containerBedId?: string | null;
    containerObjectId?: string | null;
  },
  context: z.RefinementCtx,
) {
  validateBedLayout(data, context);
  if (requiresGardenObjectVolume(data.objectType) && (data.volumeLiters === null || data.volumeLiters === undefined)) {
    context.addIssue({
      code: "custom",
      message: "Bitte das Volumen in Litern angeben.",
      path: ["volumeLiters"],
    });
  }
  if (!requiresGardenObjectVolume(data.objectType) && data.volumeLiters !== null && data.volumeLiters !== undefined) {
    context.addIssue({
      code: "custom",
      message: "Für diesen Objekttyp ist kein Volumen vorgesehen.",
      path: ["volumeLiters"],
    });
  }
  if (data.containerBedId && data.containerObjectId) {
    context.addIssue({
      code: "custom",
      message: "Ein Pflanzsack kann nur einem Behälter zugeordnet werden.",
      path: ["containerObjectId"],
    });
  }
  if (data.objectType !== "plant_sack" && (data.containerBedId || data.containerObjectId)) {
    context.addIssue({
      code: "custom",
      message: "Nur Pflanzsäcke können einem Beet oder Gewächshaus zugeordnet werden.",
      path: ["containerBedId"],
    });
  }
  if (data.objectType === "plant_sack" && (data.containerBedId || data.containerObjectId) && !isBedLayout(data)) {
    context.addIssue({
      code: "custom",
      message: "Für einen zugeordneten Pflanzsack werden Position und Größe benötigt.",
      path: ["layoutX"],
    });
  }
}

export const gardenObjectSchema = z.object(gardenObjectShape).superRefine(validateGardenObject);

export const gardenObjectInputSchema = z.object({
  ...gardenObjectShape,
  elementType: z.literal("object"),
}).superRefine(validateGardenObject);

export const gardenObjectUpdateSchema = z.object({
  ...gardenObjectShape,
  elementType: z.literal("object"),
  id: idSchema,
}).superRefine(validateGardenObject);

export const pathElementInputSchema = z.object({
  ...pathShape,
  ...layoutShape(PATH_MIN_WIDTH, PATH_MAX_HEIGHT),
  elementType: z.literal("path"),
}).superRefine(validateBedLayout);

export const pathElementUpdateSchema = z.object({
  ...pathShape,
  ...layoutShape(PATH_MIN_WIDTH, PATH_MAX_HEIGHT),
}).partial().extend({ id: idSchema, elementType: z.literal("path") }).superRefine(validateBedLayout);

export const gardenElementInputSchema = z.union([pathElementInputSchema, gardenObjectInputSchema]);
export const gardenElementUpdateSchema = z.union([pathElementUpdateSchema, gardenObjectUpdateSchema]);

function requiredLayoutShape(minimumWidth: number, maximumHeight: number) {
  return {
    layoutX: z.number().int().min(0).max(MAX_GRID_COLUMNS - 1),
    layoutY: z.number().int().min(0).max(MAX_GRID_ROWS - 1),
    layoutWidth: z.number().int().min(minimumWidth).max(MAX_GRID_COLUMNS),
    layoutHeight: z.number().int().min(1).max(maximumHeight),
  };
}

export const gardenLayoutAssignmentSchema = z.discriminatedUnion("elementType", [
  z.object({
    elementType: z.literal("bed"),
    id: idSchema,
    layout: z.object({
      ...requiredLayoutShape(BED_MIN_WIDTH, BED_MAX_HEIGHT),
      rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
    }).superRefine(validateBedLayout),
  }),
  z.object({
    elementType: z.literal("path"),
    id: idSchema,
    layout: z.object(requiredLayoutShape(PATH_MIN_WIDTH, PATH_MAX_HEIGHT)).superRefine(validateBedLayout),
  }),
  z.object({
    elementType: z.literal("object"),
    id: idSchema,
    layout: z.object({
      ...requiredLayoutShape(BED_MIN_WIDTH, BED_MAX_HEIGHT),
      rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
    }).superRefine(validateBedLayout),
  }),
]);

export const gardenLayoutsRequestSchema = z.object({
  layouts: z.array(gardenLayoutAssignmentSchema).min(1).max(1200),
}).superRefine((data, context) => {
  const keys = new Set<string>();
  for (const [index, assignment] of data.layouts.entries()) {
    const key = `${assignment.elementType}:${assignment.id}`;
    if (keys.has(key)) {
      context.addIssue({
        code: "custom",
        message: "Jedes Element darf nur einmal aktualisiert werden.",
        path: ["layouts", index, "id"],
      });
    }
    keys.add(key);
  }
});

export function getGardenLayoutRowsError(
  data: Partial<Record<keyof BedLayout, number | null>>,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
) {
  if (!isBedLayout(data)) {
    return null;
  }
  const footprint = getLayoutFootprint(data);
  if (footprint.layoutX + footprint.layoutWidth > gridColumns) {
    return `Das Element ragt rechts über das Raster mit ${gridColumns} Spalten hinaus.`;
  }
  return footprint.layoutY + footprint.layoutHeight > gridRows
    ? `Das Element ragt unten über das Raster mit ${gridRows} Zeilen hinaus.`
    : null;
}

const gardenDimensionShape = {
  gardenWidthM: z.number().finite().positive("Die Gartenbreite muss größer als 0 sein.").nullable().optional(),
  gardenLengthM: z.number().finite().positive("Die Gartenlänge muss größer als 0 sein.").nullable().optional(),
};

export const gardenSettingsSchema = z.object({
  gridCellSizeCm: z.number().int().nullable().optional()
    .refine((value) => value === null || value === undefined || value === GRID_CELL_SIZE_CM, `Der Maßstab ist jetzt fest auf ${GRID_CELL_SIZE_CM} cm eingestellt.`)
    .transform(() => GRID_CELL_SIZE_CM),
  ...gardenDimensionShape,
}).superRefine((data, context) => {
  const gardenWidthM = data.gardenWidthM ?? null;
  const gardenLengthM = data.gardenLengthM ?? null;
  if ((gardenWidthM === null) !== (gardenLengthM === null)) {
    context.addIssue({
      code: "custom",
      message: "Gartenbreite und Gartenlänge müssen gemeinsam angegeben oder entfernt werden.",
      path: [gardenWidthM === null ? "gardenWidthM" : "gardenLengthM"],
    });
    return;
  }
  if (gardenWidthM === null || gardenLengthM === null) {
    return;
  }
  const grid = getGardenGrid({ gridCellSizeCm: GRID_CELL_SIZE_CM, gardenWidthM, gardenLengthM });
  if (grid.gridColumns < 1 || grid.gridColumns > MAX_GRID_COLUMNS) {
    context.addIssue({
      code: "custom",
      message: `Aus der Gartenbreite müssen zwischen 1 und ${MAX_GRID_COLUMNS} Rasterspalten entstehen.`,
      path: ["gardenWidthM"],
    });
  }
  if (grid.gridRows < 1 || grid.gridRows > MAX_GRID_ROWS) {
    context.addIssue({
      code: "custom",
      message: `Aus der Gartenlänge müssen zwischen 1 und ${MAX_GRID_ROWS} Rasterzeilen entstehen.`,
      path: ["gardenLengthM"],
    });
  }
});

const rainwaterRoofAreaSchema = z.number().finite().positive("Die Dachfläche muss größer als 0 sein.").max(100000, "Die Dachfläche ist zu groß.");
const rainwaterTankCapacitySchema = z.number().finite().positive("Die Tankkapazität muss größer als 0 sein.").max(10000000, "Die Tankkapazität ist zu groß.");
const rainwaterRunoffCoefficientSchema = z.number().finite().min(0.1, "Der Abflussbeiwert muss mindestens 0,1 sein.").max(1, "Der Abflussbeiwert darf höchstens 1 sein.");

export const rainwaterSettingsSchema = z.object({
  roofAreaM2: rainwaterRoofAreaSchema,
  tankCapacityLiters: rainwaterTankCapacitySchema,
  runoffCoefficient: rainwaterRunoffCoefficientSchema.default(0.85),
});

const rainwaterBackupShape = {
  rainwaterRoofAreaM2: rainwaterRoofAreaSchema.nullable().optional(),
  rainwaterTankCapacityLiters: rainwaterTankCapacitySchema.nullable().optional(),
  rainwaterRunoffCoefficient: rainwaterRunoffCoefficientSchema.nullable().optional(),
};

function validateRainwaterBackup(
  data: {
    rainwaterRoofAreaM2?: number | null;
    rainwaterTankCapacityLiters?: number | null;
    rainwaterRunoffCoefficient?: number | null;
  },
  context: z.RefinementCtx,
) {
  const values = [
    data.rainwaterRoofAreaM2 ?? null,
    data.rainwaterTankCapacityLiters ?? null,
    data.rainwaterRunoffCoefficient ?? null,
  ];
  if (values.every((value) => value === null) || values.every((value) => value !== null)) {
    return;
  }
  context.addIssue({
    code: "custom",
    message: "Dachfläche, Tankkapazität und Abflussbeiwert müssen gemeinsam angegeben werden.",
    path: ["rainwaterRoofAreaM2"],
  });
}

export const gardenBackupSettingsSchema = z.object({
  gridCellSizeCm: z.number().int().min(5).max(200).nullable(),
  ...gardenDimensionShape,
  ...rainwaterBackupShape,
  gridColumns: z.number().int().min(1).max(MAX_GRID_COLUMNS).optional(),
  gridRows: z.number().int().min(1).max(MAX_GRID_ROWS).optional(),
}).superRefine((data, context) => {
  validateRainwaterBackup(data, context);
  const gardenWidthM = data.gardenWidthM ?? null;
  const gardenLengthM = data.gardenLengthM ?? null;
  if ((gardenWidthM === null) !== (gardenLengthM === null)) {
    context.addIssue({
      code: "custom",
      message: "Gartenbreite und Gartenlänge müssen gemeinsam angegeben oder entfernt werden.",
      path: [gardenWidthM === null ? "gardenWidthM" : "gardenLengthM"],
    });
    return;
  }
  const hasColumns = data.gridColumns !== undefined;
  const hasRows = data.gridRows !== undefined;
  if (hasColumns !== hasRows) {
    context.addIssue({
      code: "custom",
      message: "Rasterspalten und -zeilen müssen gemeinsam angegeben werden.",
      path: ["gridRows"],
    });
  }
  if ((hasColumns || hasRows) && data.gridCellSizeCm !== GRID_CELL_SIZE_CM) {
    context.addIssue({
      code: "custom",
      message: `Ein Backup mit gespeicherten Rastermaßen verwendet ${GRID_CELL_SIZE_CM} cm pro Feld.`,
      path: ["gridCellSizeCm"],
    });
  }
  if (gardenWidthM !== null && gardenLengthM !== null) {
    const grid = getGardenGrid({ gridCellSizeCm: GRID_CELL_SIZE_CM, gardenWidthM, gardenLengthM });
    if (grid.gridColumns > MAX_GRID_COLUMNS || grid.gridRows > MAX_GRID_ROWS) {
      context.addIssue({
        code: "custom",
        message: "Die Gartenmaße überschreiten die maximalen Rasterdimensionen.",
        path: ["gardenLengthM"],
      });
    }
  }
});

export const gardenLocationSchema = z.object({
  locationLabel: z.string().trim().min(1, "Bitte einen Ort auswählen.").max(120, "Der Ortsname ist zu lang.").nullable(),
  locationLat: z.number().finite().min(-90).max(90).nullable(),
  locationLon: z.number().finite().min(-180).max(180).nullable(),
}).superRefine((data, context) => {
  const values = [data.locationLabel, data.locationLat, data.locationLon];
  if (values.every((value) => value === null) || values.every((value) => value !== null)) {
    return;
  }
  context.addIssue({
    code: "custom",
    message: "Ortsname und Koordinaten müssen gemeinsam gespeichert oder entfernt werden.",
    path: ["locationLabel"],
  });
});

const plantShape = {
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  emoji: z.string().trim().min(1, "Emoji ist erforderlich.").max(8, "Emoji ist zu lang."),
  bedId: z.string().min(1, "Bitte ein Beet auswählen.").uuid("Ungültige Beet-ID.").optional().nullable(),
  locationType: z.enum(PLANT_LOCATION_TYPES),
  planted: dateSchema,
  bedUntil: optionalDateSchema,
  harvestStart: optionalDateSchema,
  harvestEnd: optionalDateSchema,
  waterNeeds: z.enum(["hoch", "mittel", "niedrig"]),
  status: z.enum(["geplant", "gepflanzt", "wachsend", "erntereif"]),
  sunNeed: optionalTextSchema,
  height: optionalTextSchema,
  spacing: optionalTextSchema,
  companion: optionalTextSchema,
  category: categorySchema,
  variety: varietySchema,
  seedId: z.string().uuid("Ungültige Saatgut-ID.").optional().nullable(),
};

function validatePlantLocation(
  data: { bedId?: string | null; locationType: string },
  context: z.RefinementCtx,
) {
  if (data.locationType === "beet" && !data.bedId) {
    context.addIssue({
      code: "custom",
      message: "Bitte ein Beet auswählen.",
      path: ["bedId"],
    });
  }
  if (data.locationType !== "beet" && data.bedId) {
    context.addIssue({
      code: "custom",
      message: "Pflanzen ohne Beet dürfen keine Beet-ID haben.",
      path: ["bedId"],
    });
  }
}

function validatePlantDates(
  data: { planted?: string; bedUntil?: string | null },
  context: z.RefinementCtx,
) {
  if (data.planted && data.bedUntil && data.bedUntil < data.planted) {
    context.addIssue({
      code: "custom",
      message: "„Beet belegt bis“ darf nicht vor dem Pflanzdatum liegen.",
      path: ["bedUntil"],
    });
  }
}

export const plantDateSchema = z.object({
  planted: plantShape.planted,
  bedUntil: plantShape.bedUntil,
}).superRefine(validatePlantDates);

export const plantLocationSchema = z.object({
  bedId: plantShape.bedId,
  locationType: plantShape.locationType,
}).superRefine(validatePlantLocation);

const plantSchema = z.object(plantShape);

export const plantInputSchema = plantSchema.extend({
  emoji: plantShape.emoji.default("🌱"),
  waterNeeds: plantShape.waterNeeds.default("mittel"),
  status: plantShape.status.default("gepflanzt"),
  locationType: plantShape.locationType.default("beet"),
}).superRefine((data, context) => {
  validatePlantLocation(data, context);
  validatePlantDates(data, context);
});

export const gardenElementRestoreSchema = z.union([
  z.object({
    elementType: z.literal("bed"),
    element: z.intersection(bedInputSchema, z.object({ id: idSchema })),
    plants: z.array(z.intersection(plantInputSchema, z.object({ id: idSchema }))).max(500),
  }).superRefine((data, context) => {
    for (const [index, plant] of data.plants.entries()) {
      if (plant.bedId !== data.element.id) {
        context.addIssue({
          code: "custom",
          message: "Eine Pflanze verweist auf ein ungültiges Beet.",
          path: ["plants", index, "bedId"],
        });
      }
    }
  }),
  z.object({
    elementType: z.literal("path"),
    element: z.intersection(pathInputSchema, z.object({ id: idSchema })),
  }),
  z.object({
    elementType: z.literal("object"),
    element: z.intersection(gardenObjectSchema, z.object({ id: idSchema })),
  }),
]).superRefine((data, context) => {
  if (!isBedLayout(data.element)) {
    context.addIssue({
      code: "custom",
      message: "Für die Wiederherstellung werden Position und Größe vollständig benötigt.",
      path: ["element", "layoutX"],
    });
  }
  if (data.elementType === "bed") {
    const plantIds = new Set<string>();
    for (const [index, plant] of data.plants.entries()) {
      if (plantIds.has(plant.id)) {
        context.addIssue({
          code: "custom",
          message: "Jede Pflanze darf nur einmal wiederhergestellt werden.",
          path: ["plants", index, "id"],
        });
      }
      plantIds.add(plant.id);
    }
  }
});

export type GardenElementRestore = z.infer<typeof gardenElementRestoreSchema>;

export const plantUpdateSchema = plantSchema.partial().extend({ id: idSchema }).superRefine(validatePlantDates);

const reminderShape = {
  title: z.string().trim().min(1, "Titel ist erforderlich.").max(100, "Titel ist zu lang."),
  date: dateSchema,
  type: z.enum(["giessen", "duengen", "ernte", "pflege", "samen"]),
  done: z.boolean(),
  priority: z.enum(["hoch", "normal", "niedrig"]),
};
const reminderSchema = z.object(reminderShape);

export const reminderInputSchema = reminderSchema.extend({
  done: reminderShape.done.default(false),
  priority: reminderShape.priority.default("normal"),
});

export const calendarReminderImportSchema = z.object({
  items: z.array(reminderInputSchema).min(1, "Bitte mindestens eine Erinnerung auswählen.").max(100),
});

export const reminderUpdateSchema = reminderSchema.partial().extend({ id: idSchema });

export const wateringTaskUpdateSchema = z.object({
  bedId: idSchema,
  date: dateSchema,
  status: z.enum(["open", "done", "skipped"]),
});

export const googleCalendarSelectionSchema = z.object({
  calendarId: z.string().trim().min(1, "Bitte einen Kalender auswählen.").max(255, "Kalender-ID ist zu lang."),
});

export const googleCalendarDisconnectSchema = z.object({
  deleteEvents: z.boolean().default(false),
});

const journalDateSchema = z.preprocess(
  (value) => value === "" ? null : value,
  dateSchema.optional().nullable(),
);
const journalTitleSchema = z.preprocess(
  (value) => value === "" ? null : value,
  z.string().trim().min(1, "Titel darf nicht leer sein.").max(100, "Titel ist zu lang.").optional().nullable(),
);
export const journalTagsSchema = z.array(z.string())
  .transform(normalizeJournalTags)
  .pipe(z.array(z.string().trim().min(1, "Tag darf nicht leer sein.").max(30, "Ein Tag ist zu lang.")).max(8, "Höchstens 8 Tags sind erlaubt."));

const journalShape = {
  plantId: z.string().uuid("Ungültige Pflanzen-ID.").optional().nullable(),
  seedId: z.string().uuid("Ungültige Saatgut-ID.").optional().nullable(),
  date: journalDateSchema,
  title: journalTitleSchema,
  content: z.string().trim().min(1, "Inhalt ist erforderlich.").max(10000, "Inhalt ist zu lang."),
  mood: z.string().trim().max(50, "Stimmung ist zu lang.").optional().nullable(),
  entryType: z.enum(JOURNAL_ENTRY_TYPES),
  tags: journalTagsSchema,
};

export const journalInputSchema = z.object(journalShape).extend({
  entryType: journalShape.entryType.default("notiz"),
  tags: journalShape.tags.default([]),
});

export const journalUpdateSchema = z.object(journalShape).partial().extend({ id: idSchema });

export const harvestInputSchema = z.object({
  plantId: z.string().uuid("Bitte eine Pflanze auswählen."),
  date: dateSchema,
  quantity: z
    .number()
    .positive("Menge muss größer als 0 sein.")
    .max(100000, "Menge ist zu groß."),
  notes: z.string().trim().max(500, "Notiz ist zu lang.").optional().nullable(),
});

export const harvestUpdateSchema = harvestInputSchema.partial().extend({ id: idSchema });

const seedShape = {
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  category: categorySchema,
  variety: varietySchema,
  quantity: z.coerce.number().int().min(0).max(100000),
  expiry: dateSchema.optional().nullable(),
  location: z.string().trim().max(100, "Lagerort ist zu lang.").optional().nullable(),
};
const seedSchema = z.object(seedShape);

export const seedInputSchema = seedSchema.extend({
  quantity: seedShape.quantity.default(1),
});

export const seedUpdateSchema = seedSchema.partial().extend({ id: idSchema });
