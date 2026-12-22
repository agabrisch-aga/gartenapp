import { and, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { photos } from "@/db/schema";
import { isSupportedImageType } from "@/lib/analyse";
import { today } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { assertGardenPlant, requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { isValidPhotoSize } from "@/lib/photos";
import { idRequestSchema, idSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    const result = await getDb().query.photos.findMany({
      where: eq(photos.gardenId, auth.garden.id),
      with: { plant: true },
      orderBy: [desc(photos.date), desc(photos.createdAt)],
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Ungültiges Formular." }, { status: 400 });
    }

    const image = formData.get("image");
    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Bitte ein Bild auswählen." }, { status: 400 });
    }
    if (!isSupportedImageType(image.type)) {
      return NextResponse.json({ error: "Nur JPEG-, PNG- und WebP-Bilder werden unterstützt." }, { status: 400 });
    }
    if (!isValidPhotoSize(image.size)) {
      return NextResponse.json({ error: "Das Bild ist größer als 2 MB." }, { status: 400 });
    }

    const plantIdValue = formData.get("plantId");
    const plantId = typeof plantIdValue === "string" && plantIdValue ? plantIdValue : null;
    if (plantId && !idSchema.safeParse(plantId).success) {
      return NextResponse.json({ error: "Ungültige Pflanzen-ID." }, { status: 400 });
    }
    await assertGardenPlant(auth.garden.id, plantId);

    const dateValue = formData.get("date");
    const date = typeof dateValue === "string" && dateValue ? dateValue : today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: "Datum muss im Format JJJJ-MM-TT sein." }, { status: 400 });
    }

    const noteValue = formData.get("note");
    const note = typeof noteValue === "string" && noteValue.trim() ? noteValue.trim() : null;
    if (note && note.length > 500) {
      return NextResponse.json({ error: "Notiz ist zu lang." }, { status: 400 });
    }

    const bytes = await image.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const url = `data:${image.type};base64,${base64}`;
    const [photo] = await getDb()
      .insert(photos)
      .values({ plantId, url, date, note, gardenId: auth.garden.id })
      .returning();
    return NextResponse.json(photo, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(photos)
      .where(and(eq(photos.id, id), eq(photos.gardenId, auth.garden.id)))
      .returning({ id: photos.id });

    if (!deleted) {
      return NextResponse.json({ error: "Foto nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
