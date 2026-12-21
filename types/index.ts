import type { z } from "zod";
import type { beds, harvestEntries, journalEntries, photos, plants, reminders, seeds } from "@/db/schema";
import type {
  bedInputSchema,
  harvestInputSchema,
  journalInputSchema,
  plantInputSchema,
  reminderInputSchema,
  seedInputSchema,
} from "@/lib/validations";

export type Bed = typeof beds.$inferSelect;
export type Plant = typeof plants.$inferSelect;
export type Reminder = typeof reminders.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type HarvestEntry = typeof harvestEntries.$inferSelect;
export type Seed = typeof seeds.$inferSelect;
export type Photo = typeof photos.$inferSelect;

export type BedWithPlants = Bed & { plants: Plant[] };
export type PlantWithBed = Plant & { bed: Bed };
export type JournalEntryWithPlant = JournalEntry & { plant: Plant | null };
export type HarvestEntryWithPlant = HarvestEntry & { plant: Plant };
export type PhotoWithPlant = Photo & { plant: Plant | null };

export type BedInput = z.infer<typeof bedInputSchema>;
export type PlantInput = z.infer<typeof plantInputSchema>;
export type ReminderInput = z.infer<typeof reminderInputSchema>;
export type JournalInput = z.infer<typeof journalInputSchema>;
export type HarvestInput = z.infer<typeof harvestInputSchema>;
export type SeedInput = z.infer<typeof seedInputSchema>;
