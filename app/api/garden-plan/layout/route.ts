import { and, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds, gardenPaths } from "@/db/schema";
import { AuthError } from "@/lib/auth-error";
import { layoutsEqual, readBedLayout } from "@/lib/bed-layout";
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
      let resolved: Awaited<ReturnType<typeof getGardenLayoutItems>>;
      try {
        resolved = resolveGardenLayoutAssignments(items, body.layouts, auth.garden.gridRows, auth.garden.gridColumns);
      } catch (error) {
        throw new AuthError(409, error instanceof Error ? error.message : "Die Anordnung ist nicht gültig.");
      }
      const timestamp = new Date().toISOString();
      for (const item of resolved) {
        const original = items.find((candidate) => candidate.id === item.id && candidate.elementType === item.elementType);
        const before = readBedLayout(original);
        const after = readBedLayout(item);
        if (!original || !after || (before && layoutsEqual(before, after))) {
          continue;
        }
        if (item.elementType === "bed") {
          const updated = await tx.update(beds).set({
            ...after,
            updatedAt: timestamp,
          }).where(and(eq(beds.id, item.id), eq(beds.gardenId, auth.garden.id))).returning({ id: beds.id });
          if (!updated[0]) {
            throw new AuthError(404, "Beet nicht gefunden.");
          }
        } else {
          const updated = await tx.update(gardenPaths).set({
            ...after,
            updatedAt: timestamp,
          }).where(and(eq(gardenPaths.id, item.id), eq(gardenPaths.gardenId, auth.garden.id))).returning({ id: gardenPaths.id });
          if (!updated[0]) {
            throw new AuthError(404, "Element nicht gefunden.");
          }
        }
      }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
