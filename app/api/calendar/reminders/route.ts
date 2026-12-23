import { eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { reminders } from "@/db/schema";
import { getDb } from "@/lib/db";
import { selectNewCalendarReminders } from "@/lib/garden-calendar";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { calendarReminderImportSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = calendarReminderImportSchema.parse(await request.json());
    const result = await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${auth.garden.id}))`);
      const existing = await tx
        .select({ title: reminders.title, date: reminders.date, type: reminders.type })
        .from(reminders)
        .where(eq(reminders.gardenId, auth.garden.id));
      const selection = selectNewCalendarReminders(data.items, existing);

      for (const item of selection.items) {
        await tx.insert(reminders).values({ ...item, done: false, gardenId: auth.garden.id });
      }

      return { created: selection.items.length, skipped: selection.skipped };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
