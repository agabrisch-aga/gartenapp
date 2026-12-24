import { and, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds, gardenPaths } from "@/db/schema";
import { AuthError } from "@/lib/auth-error";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { getGardenLayoutItems } from "@/lib/garden-layout-server";
import { resolveGardenLayoutAssignments } from "@/lib/garden-plan-editor";
import { errorResponse } from "@/lib/http";
import { gardenLayoutsRequestSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const body = gardenLayoutsRequestSchema.parse(await request.json());
    await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${auth.garden.id}))`);
      const items = await getGardenLayoutItems(auth.garden.id, tx);
      try {
        resolveGardenLayoutAssignments(items, body.layouts, auth.garden.gridRows, auth.garden.gridColumns);
      } catch (error) {
        throw new AuthError(409, error instanceof Error ? error.message : "Die Anordnung ist nicht gültig.");
      }
      const timestamp = new Date().toISOString();
      for (const assignment of body.layouts) {
        if (assignment.elementType === "bed") {
          const updated = await tx.update(beds).set({
            ...assignment.layout,
            updatedAt: timestamp,
          }).where(and(eq(beds.id, assignment.id), eq(beds.gardenId, auth.garden.id))).returning({ id: beds.id });
          if (!updated[0]) {
            throw new AuthError(404, "Beet nicht gefunden.");
          }
        } else {
          const updated = await tx.update(gardenPaths).set({
            ...assignment.layout,
            updatedAt: timestamp,
          }).where(and(eq(gardenPaths.id, assignment.id), eq(gardenPaths.gardenId, auth.garden.id))).returning({ id: gardenPaths.id });
          if (!updated[0]) {
            throw new AuthError(404, "Weg nicht gefunden.");
          }
        }
      }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
