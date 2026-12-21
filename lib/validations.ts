import { z } from "zod";

export const idSchema = z.string().uuid("Ungültige ID.");
export const idRequestSchema = z.object({ id: idSchema });

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Datum muss im Format JJJJ-MM-TT sein.");
const optionalDateSchema = dateSchema.optional().nullable();
const optionalTextSchema = z.string().trim().max(100).optional().nullable();

const bedShape = {
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Farbe muss ein Hex-Wert sein."),
};
const bedSchema = z.object(bedShape);

export const bedInputSchema = bedSchema.extend({
  color: bedShape.color.default("#059669"),
});

export const bedUpdateSchema = bedSchema.partial().extend({ id: idSchema });

const plantShape = {
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  emoji: z.string().trim().min(1, "Emoji ist erforderlich.").max(8, "Emoji ist zu lang."),
  bedId: z.string().min(1, "Bitte ein Beet auswählen.").uuid("Ungültige Beet-ID."),
  planted: dateSchema,
  harvestStart: optionalDateSchema,
  harvestEnd: optionalDateSchema,
  waterNeeds: z.enum(["hoch", "mittel", "niedrig"]),
  status: z.enum(["gepflanzt", "wachsend", "erntereif"]),
  sunNeed: optionalTextSchema,
  spacing: optionalTextSchema,
  companion: optionalTextSchema,
};
const plantSchema = z.object(plantShape);

export const plantInputSchema = plantSchema.extend({
  emoji: plantShape.emoji.default("🌱"),
  waterNeeds: plantShape.waterNeeds.default("mittel"),
  status: plantShape.status.default("gepflanzt"),
});

export const plantUpdateSchema = plantSchema.partial().extend({ id: idSchema });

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

export const reminderUpdateSchema = reminderSchema.partial().extend({ id: idSchema });

export const journalInputSchema = z.object({
  plantId: z.string().uuid("Ungültige Pflanzen-ID.").optional().nullable(),
  date: dateSchema,
  title: z.string().trim().min(1, "Titel ist erforderlich.").max(100, "Titel ist zu lang."),
  content: z.string().trim().min(1, "Inhalt ist erforderlich."),
  mood: z.string().trim().max(50, "Stimmung ist zu lang.").optional().nullable(),
});

export const journalUpdateSchema = journalInputSchema.partial().extend({ id: idSchema });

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
  quantity: z.coerce.number().int().min(0).max(100000),
  expiry: dateSchema.optional().nullable(),
  location: z.string().trim().max(100, "Lagerort ist zu lang.").optional().nullable(),
};
const seedSchema = z.object(seedShape);

export const seedInputSchema = seedSchema.extend({
  quantity: seedShape.quantity.default(1),
});

export const seedUpdateSchema = seedSchema.partial().extend({ id: idSchema });
