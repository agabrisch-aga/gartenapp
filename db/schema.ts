import { relations, sql } from "drizzle-orm";
import { boolean, date, doublePrecision, integer, pgTable, text, timestamp, uniqueIndex, type AnyPgColumn } from "drizzle-orm/pg-core";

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

function gardenId() {
  return text("garden_id")
    .notNull()
    .references(() => gardens.id, { onDelete: "cascade" });
}

export const users = pgTable("users", {
  id: primaryId(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const gardens = pgTable("gardens", {
  id: primaryId(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  gridCellSizeCm: integer("grid_cell_size_cm").notNull().default(25),
  gridColumns: integer("grid_columns").notNull().default(12),
  gridRows: integer("grid_rows").notNull().default(100),
  gardenWidthM: doublePrecision("garden_width_m"),
  gardenLengthM: doublePrecision("garden_length_m"),
  locationLabel: text("location_label"),
  locationLat: doublePrecision("location_lat"),
  locationLon: doublePrecision("location_lon"),
  rainwaterRoofAreaM2: doublePrecision("rainwater_roof_area_m2"),
  rainwaterTankCapacityLiters: doublePrecision("rainwater_tank_capacity_liters"),
  rainwaterRunoffCoefficient: doublePrecision("rainwater_runoff_coefficient"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
  createdAt: createdAt(),
});

export const userSecrets = pgTable("user_secrets", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  ciphertext: text("ciphertext").notNull(),
  iv: text("iv").notNull(),
  authTag: text("auth_tag").notNull(),
  keyVersion: integer("key_version").notNull().default(1),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const googleCalendarConnections = pgTable("google_calendar_connections", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  refreshCiphertext: text("refresh_ciphertext").notNull(),
  refreshIv: text("refresh_iv").notNull(),
  refreshAuthTag: text("refresh_auth_tag").notNull(),
  keyVersion: integer("key_version").notNull().default(1),
  scope: text("scope").notNull(),
  calendarId: text("calendar_id"),
  calendarSummary: text("calendar_summary"),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true, mode: "string" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const googleCalendarSyncEntries = pgTable("google_calendar_sync_entries", {
  reminderId: text("reminder_id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  googleEventId: text("google_event_id").notNull(),
  calendarId: text("calendar_id").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const beds = pgTable("beds", {
  id: primaryId(),
  gardenId: gardenId(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#059669"),
  layoutX: integer("layout_x"),
  layoutY: integer("layout_y"),
  layoutWidth: integer("layout_width"),
  layoutHeight: integer("layout_height"),
  rotation: integer("rotation").notNull().default(0),
  sunExposure: text("sun_exposure"),
  soilMoisture: text("soil_moisture"),
  soilType: text("soil_type"),
  wateringEnabled: boolean("watering_enabled").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const gardenPaths = pgTable("garden_paths", {
  id: primaryId(),
  gardenId: gardenId(),
  name: text("name").notNull(),
  surface: text("surface").notNull().default("erde"),
  objectType: text("object_type").notNull().default("path"),
  volumeLiters: doublePrecision("volume_liters"),
  containerBedId: text("container_bed_id").references(() => beds.id, { onDelete: "cascade" }),
  containerObjectId: text("container_object_id").references((): AnyPgColumn => gardenPaths.id, { onDelete: "cascade" }),
  color: text("color").notNull().default("#D7CDBB"),
  layoutX: integer("layout_x"),
  layoutY: integer("layout_y"),
  layoutWidth: integer("layout_width"),
  layoutHeight: integer("layout_height"),
  rotation: integer("rotation").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const plants = pgTable("plants", {
  id: primaryId(),
  gardenId: gardenId(),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("🌱"),
  bedId: text("bed_id")
    .references(() => beds.id, { onDelete: "cascade" }),
  locationType: text("location_type").notNull().default("beet"),
  planted: date("planted", { mode: "string" }).notNull(),
  bedUntil: date("bed_until", { mode: "string" }),
  harvestStart: date("harvest_start", { mode: "string" }),
  harvestEnd: date("harvest_end", { mode: "string" }),
  waterNeeds: text("water_needs").notNull().default("mittel"),
  status: text("status").notNull().default("gepflanzt"),
  sunNeed: text("sun_need"),
  height: text("height"),
  spacing: text("spacing"),
  companion: text("companion"),
  category: text("category"),
  variety: text("variety"),
  seedId: text("seed_id").references(() => seeds.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const reminders = pgTable("reminders", {
  id: primaryId(),
  gardenId: gardenId(),
  title: text("title").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  type: text("type").notNull(),
  done: boolean("done").notNull().default(false),
  priority: text("priority").notNull().default("normal"),
  createdAt: createdAt(),
});

export const wateringTasks = pgTable("watering_tasks", {
  id: primaryId(),
  gardenId: gardenId(),
  bedId: text("bed_id").notNull().references(() => beds.id, { onDelete: "cascade" }),
  date: date("date", { mode: "string" }).notNull(),
  liters: doublePrecision("liters").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (table) => [
  uniqueIndex("watering_tasks_garden_bed_date_unique").on(table.gardenId, table.bedId, table.date),
]);

export const journalEntries = pgTable("journal_entries", {
  id: primaryId(),
  gardenId: gardenId(),
  plantId: text("plant_id").references(() => plants.id, { onDelete: "set null" }),
  seedId: text("seed_id").references(() => seeds.id, { onDelete: "set null" }),
  date: date("date", { mode: "string" }),
  title: text("title"),
  content: text("content").notNull(),
  mood: text("mood"),
  entryType: text("entry_type").notNull().default("notiz"),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  createdAt: createdAt(),
});

export const harvestEntries = pgTable("harvest_entries", {
  id: primaryId(),
  gardenId: gardenId(),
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
  gardenId: gardenId(),
  name: text("name").notNull(),
  category: text("category"),
  variety: text("variety"),
  quantity: integer("quantity").notNull().default(1),
  expiry: date("expiry", { mode: "string" }),
  location: text("location"),
  createdAt: createdAt(),
});

export const photos = pgTable("photos", {
  id: primaryId(),
  gardenId: gardenId(),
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
  seed: one(seeds, {
    fields: [journalEntries.seedId],
    references: [seeds.id],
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
