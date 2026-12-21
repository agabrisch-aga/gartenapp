import { z } from "zod";

const dateValueSchema = z.string().trim().max(50).optional();

export const plantDictationSchema = z.object({
  task: z.literal("plant"),
  name: z.string().trim().min(1),
  bedName: z.string().trim().min(1),
  plantedDate: dateValueSchema,
  emoji: z.string().trim().max(8).optional(),
});

export const harvestDictationSchema = z.object({
  task: z.literal("harvest"),
  plantName: z.string().trim().min(1),
  date: dateValueSchema,
  quantity: z.coerce.number().positive(),
  notes: z.string().trim().max(500).optional(),
});

export const journalDictationSchema = z.object({
  task: z.literal("journal"),
  title: z.string().trim().min(1),
  content: z.string().trim().min(1).optional(),
  date: dateValueSchema,
  plantName: z.string().trim().min(1).optional(),
  mood: z.string().trim().max(50).optional(),
});

export const reminderDictationSchema = z.object({
  task: z.literal("reminder"),
  title: z.string().trim().min(1),
  date: dateValueSchema,
  type: z.enum(["giessen", "duengen", "ernte", "pflege", "samen"]).optional(),
  priority: z.enum(["niedrig", "normal", "hoch"]).optional(),
});

export const dictationResultSchema = z.discriminatedUnion("task", [
  plantDictationSchema,
  harvestDictationSchema,
  journalDictationSchema,
  reminderDictationSchema,
]);

export type DictationResult = z.infer<typeof dictationResultSchema>;

export function normalizeDate(value?: string | null): string | null {
  if (!value) {
    return null;
  }

  const input = value.trim();
  const isoMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const germanMatch = input.match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\.?$/);

  if (!isoMatch && !germanMatch) {
    return null;
  }

  const year = isoMatch ? Number(isoMatch[1]) : germanMatch?.[3] ? Number(germanMatch[3]) : new Date().getFullYear();
  const month = isoMatch ? Number(isoMatch[2]) : Number(germanMatch?.[2]);
  const day = isoMatch ? Number(isoMatch[3]) : Number(germanMatch?.[1]);
  const date = new Date(year, month - 1, day);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
