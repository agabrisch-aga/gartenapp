import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { reminders } from "@/db/schema";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { idRequestSchema, reminderInputSchema, reminderUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    const result = await getDb()
      .select()
      .from(reminders)
      .where(eq(reminders.gardenId, auth.garden.id))
      .orderBy(asc(reminders.date), asc(reminders.createdAt));
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = reminderInputSchema.parse(await request.json());
    const [reminder] = await getDb().insert(reminders).values({ ...data, gardenId: auth.garden.id }).returning();
    return NextResponse.json(reminder, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id, ...data } = reminderUpdateSchema.parse(await request.json());
    const [reminder] = await getDb()
      .update(reminders)
      .set(data)
      .where(and(eq(reminders.id, id), eq(reminders.gardenId, auth.garden.id)))
      .returning();

    if (!reminder) {
      return NextResponse.json({ error: "Erinnerung nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json(reminder);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(reminders)
      .where(and(eq(reminders.id, id), eq(reminders.gardenId, auth.garden.id)))
      .returning({ id: reminders.id });

    if (!deleted) {
      return NextResponse.json({ error: "Erinnerung nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
