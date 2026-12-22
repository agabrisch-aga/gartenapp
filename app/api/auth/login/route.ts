import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardens, users } from "@/db/schema";
import { assertSameOrigin, createAuthSession } from "@/lib/auth";
import { loginSchema } from "@/lib/auth-validation";
import { assertAuthRateLimit } from "@/lib/auth-route";
import { AuthError } from "@/lib/auth-error";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { DUMMY_PASSWORD_HASH, verifyPassword } from "@/lib/password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertAuthRateLimit(request, "login");
    const data = loginSchema.parse(await request.json());
    const db = getDb();
    const [record] = await db
      .select({
        userId: users.id,
        email: users.email,
        displayName: users.displayName,
        passwordHash: users.passwordHash,
        gardenId: gardens.id,
        gardenName: gardens.name,
      })
      .from(users)
      .innerJoin(gardens, eq(gardens.ownerId, users.id))
      .where(eq(users.email, data.email))
      .limit(1);

    const valid = await verifyPassword(data.password, record?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!record || !valid) {
      throw new AuthError(401, "E-Mail-Adresse oder Passwort ist falsch.");
    }

    await createAuthSession(record.userId);
    return NextResponse.json({
      user: { id: record.userId, email: record.email, displayName: record.displayName },
      garden: { id: record.gardenId, name: record.gardenName },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
