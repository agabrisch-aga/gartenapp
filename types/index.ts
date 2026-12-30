import type { z } from "zod";
import type { beds, gardenPaths, gardens, googleCalendarConnections, googleCalendarSyncEntries, harvestEntries, journalEntries, photos, plants, reminders, seeds, wateringTasks } from "@/db/schema";
import type {
  bedInputSchema,
  gardenSettingsSchema,
  harvestInputSchema,
  journalInputSchema,
  pathInputSchema,
  plantInputSchema,
  reminderInputSchema,
  seedInputSchema,
} from "@/lib/validations";

export type Garden = typeof gardens.$inferSelect;
export type Bed = typeof beds.$inferSelect;
export type GardenPath = typeof gardenPaths.$inferSelect;
export type Plant = typeof plants.$inferSelect;
export type Reminder = typeof reminders.$inferSelect;
export type WateringTask = typeof wateringTasks.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type HarvestEntry = typeof harvestEntries.$inferSelect;
export type Seed = typeof seeds.$inferSelect;
export type Photo = typeof photos.$inferSelect;
export type GoogleCalendarConnection = typeof googleCalendarConnections.$inferSelect;
export type GoogleCalendarSyncEntry = typeof googleCalendarSyncEntries.$inferSelect;

export type GoogleCalendarStatus = {
  configured: boolean;
  connected: boolean;
  calendarId: string | null;
  calendarSummary: string | null;
  lastSyncAt: string | null;
  syncCount: number;
};

export type GoogleCalendarListEntry = {
  id: string;
  summary: string;
  primary: boolean;
  accessRole: string;
};

export type GoogleCalendarSyncResult = {
  created: number;
  updated: number;
  deleted: number;
  failed: number;
};

export type BedWithPlants = Bed & { plants: Plant[] };
export type PlantWithBed = Plant & { bed: Bed | null };
export type JournalEntryWithPlant = JournalEntry & { plant: Plant | null; seed: Seed | null };
export type HarvestEntryWithPlant = HarvestEntry & { plant: Plant };
export type PhotoWithPlant = Photo & { plant: Plant | null };

export type BedInput = z.infer<typeof bedInputSchema>;
export type GardenPathInput = z.infer<typeof pathInputSchema>;
export type GardenSettingsInput = z.infer<typeof gardenSettingsSchema>;
export type PlantInput = z.infer<typeof plantInputSchema>;
export type ReminderInput = z.infer<typeof reminderInputSchema>;
export type JournalInput = z.infer<typeof journalInputSchema>;
export type HarvestInput = z.infer<typeof harvestInputSchema>;
export type SeedInput = z.infer<typeof seedInputSchema>;
