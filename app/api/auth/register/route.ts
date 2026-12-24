import { sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardens, users } from "@/db/schema";
import { assertSameOrigin, createAuthSession } from "@/lib/auth";
import { registerSchema } from "@/lib/auth-validation";
import { assertAuthRateLimit, isUniqueViolation } from "@/lib/auth-route";
import { AuthError } from "@/lib/auth-error";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { getGardenGrid } from "@/lib/garden-grid";
import { hashPassword } from "@/lib/password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertAuthRateLimit(request, "register", 10);
    const data = registerSchema.parse(await request.json());
    const db = getDb();
    const passwordHash = await hashPassword(data.password);
    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(724195)`);
      const existingUsers = await tx.select({ id: users.id }).from(users).limit(1);
      if (existingUsers.length === 0) {
        throw new AuthError(403, "Bitte lege zuerst den initialen Benutzer mit dem CLI-Skript an.");
      }
      const [user] = await tx
        .insert(users)
        .values({ email: data.email, passwordHash, displayName: data.displayName })
        .returning({ id: users.id, email: users.email, displayName: users.displayName });
      if (!user) {
        throw new Error("Benutzer konnte nicht angelegt werden.");
      }
      const [garden] = await tx
        .insert(gardens)
        .values({ ownerId: user.id, name: data.gardenName })
        .returning({
          id: gardens.id,
          name: gardens.name,
          gridCellSizeCm: gardens.gridCellSizeCm,
          gridColumns: gardens.gridColumns,
          gridRows: gardens.gridRows,
          gardenWidthM: gardens.gardenWidthM,
          gardenLengthM: gardens.gardenLengthM,
          locationLabel: gardens.locationLabel,
          locationLat: gardens.locationLat,
          locationLon: gardens.locationLon,
        });
      if (!garden) {
        throw new Error("Garten konnte nicht angelegt werden.");
      }
      return { user, garden: { ...garden, ...getGardenGrid(garden) } };
    });

    await createAuthSession(result.user.id);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "Diese E-Mail-Adresse ist bereits registriert." }, { status: 409 });
    }
    return errorResponse(error);
  }
}
