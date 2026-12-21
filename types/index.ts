import type { z } from "zod";
import type { beds, journalEntries, plants, reminders } from "@/db/schema";
import type {
  bedInputSchema,
  journalInputSchema,
  plantInputSchema,
  reminderInputSchema,
} from "@/lib/validations";

export type Bed = typeof beds.$inferSelect;
export type Plant = typeof plants.$inferSelect;
export type Reminder = typeof reminders.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;

export type BedWithPlants = Bed & { plants: Plant[] };
export type PlantWithBed = Plant & { bed: Bed };
export type JournalEntryWithPlant = JournalEntry & { plant: Plant | null };

export type BedInput = z.infer<typeof bedInputSchema>;
export type PlantInput = z.infer<typeof plantInputSchema>;
export type ReminderInput = z.infer<typeof reminderInputSchema>;
export type JournalInput = z.infer<typeof journalInputSchema>;
