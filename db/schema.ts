import { relations } from "drizzle-orm";
import { boolean, date, doublePrecision, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

function primaryId() {
  return text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
}

function createdAt() {
  return timestamp("created_at", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow();
}

function updatedAt() {
  return timestamp("updated_at", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow();
}

export const beds = pgTable("beds", {
  id: primaryId(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#059669"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const plants = pgTable("plants", {
  id: primaryId(),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("🌱"),
  bedId: text("bed_id")
    .notNull()
    .references(() => beds.id, { onDelete: "cascade" }),
  planted: date("planted", { mode: "string" }).notNull(),
  harvestStart: date("harvest_start", { mode: "string" }),
  harvestEnd: date("harvest_end", { mode: "string" }),
  waterNeeds: text("water_needs").notNull().default("mittel"),
  status: text("status").notNull().default("gepflanzt"),
  sunNeed: text("sun_need"),
  spacing: text("spacing"),
  companion: text("companion"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const reminders = pgTable("reminders", {
  id: primaryId(),
  title: text("title").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  type: text("type").notNull(),
  done: boolean("done").notNull().default(false),
  priority: text("priority").notNull().default("normal"),
  createdAt: createdAt(),
});

export const journalEntries = pgTable("journal_entries", {
  id: primaryId(),
  plantId: text("plant_id").references(() => plants.id, { onDelete: "set null" }),
  date: date("date", { mode: "string" }).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  mood: text("mood"),
  createdAt: createdAt(),
});

export const harvestEntries = pgTable("harvest_entries", {
  id: primaryId(),
  plantId: text("plant_id")
    .notNull()
    .references(() => plants.id, { onDelete: "cascade" }),
  date: date("date", { mode: "string" }).notNull(),
  quantity: doublePrecision("quantity").notNull(),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const seeds = pgTable("seeds", {
  id: primaryId(),
  name: text("name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  expiry: date("expiry", { mode: "string" }),
  location: text("location"),
  createdAt: createdAt(),
});

export const photos = pgTable("photos", {
  id: primaryId(),
  plantId: text("plant_id").references(() => plants.id, { onDelete: "set null" }),
  url: text("url").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  note: text("note"),
  createdAt: createdAt(),
});

export const bedsRelations = relations(beds, ({ many }) => ({
  plants: many(plants),
}));

export const plantsRelations = relations(plants, ({ one, many }) => ({
  bed: one(beds, {
    fields: [plants.bedId],
    references: [beds.id],
  }),
  journalEntries: many(journalEntries),
  harvestEntries: many(harvestEntries),
  photos: many(photos),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one }) => ({
  plant: one(plants, {
    fields: [journalEntries.plantId],
    references: [plants.id],
  }),
}));

export const harvestEntriesRelations = relations(harvestEntries, ({ one }) => ({
  plant: one(plants, {
    fields: [harvestEntries.plantId],
    references: [plants.id],
  }),
}));

export const photosRelations = relations(photos, ({ one }) => ({
  plant: one(plants, {
    fields: [photos.plantId],
    references: [plants.id],
  }),
}));
