import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { journalEntries } from "@/db/schema";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { idRequestSchema, journalInputSchema, journalUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getDb().query.journalEntries.findMany({
      with: { plant: true },
      orderBy: [desc(journalEntries.date), desc(journalEntries.createdAt)],
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = journalInputSchema.parse(await request.json());
    const [entry] = await getDb().insert(journalEntries).values(data).returning();
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...data } = journalUpdateSchema.parse(await request.json());
    const [entry] = await getDb()
      .update(journalEntries)
      .set(data)
      .where(eq(journalEntries.id, id))
      .returning();

    if (!entry) {
      return NextResponse.json({ error: "Tagebucheintrag nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json(entry);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(journalEntries)
      .where(eq(journalEntries.id, id))
      .returning({ id: journalEntries.id });

    if (!deleted) {
      return NextResponse.json({ error: "Tagebucheintrag nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
