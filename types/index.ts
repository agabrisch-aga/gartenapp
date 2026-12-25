import type { z } from "zod";
import type { beds, gardenPaths, gardens, harvestEntries, journalEntries, photos, plants, reminders, seeds } from "@/db/schema";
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
export type JournalEntry = typeof journalEntries.$inferSelect;
export type HarvestEntry = typeof harvestEntries.$inferSelect;
export type Seed = typeof seeds.$inferSelect;
export type Photo = typeof photos.$inferSelect;

export type BedWithPlants = Bed & { plants: Plant[] };
export type PlantWithBed = Plant & { bed: Bed };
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
