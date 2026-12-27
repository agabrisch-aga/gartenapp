import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { gardens, sessions, users } from "@/db/schema";
import { AuthError } from "@/lib/auth-error";
import { getDb } from "@/lib/db";
import { getGardenGrid, type GardenGrid } from "@/lib/garden-grid";
import { hashSessionToken } from "./auth-utils";

export { assertSameOrigin, hashSessionToken } from "./auth-utils";

export const SESSION_COOKIE = "garten_session";
export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_DURATION_SECONDS = SESSION_DURATION_MS / 1000;

export type AuthContext = {
  user: {
    id: string;
    email: string;
    displayName: string;
  };
  garden: GardenGrid & {
    id: string;
    name: string;
    locationLabel: string | null;
    locationLat: number | null;
    locationLon: number | null;
    rainwaterRoofAreaM2: number | null;
    rainwaterTankCapacityLiters: number | null;
    rainwaterRunoffCoefficient: number | null;
  };
  sessionTokenHash: string;
};

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
    maxAge: SESSION_DURATION_SECONDS,
  };
}

export async function createAuthSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await getDb().insert(sessions).values({
    tokenHash,
    userId,
    expiresAt: expiresAt.toISOString(),
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  return { token, tokenHash, expiresAt };
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const [result] = await getDb()
    .select({
      userId: users.id,
      email: users.email,
      displayName: users.displayName,
      gardenId: gardens.id,
      gardenName: gardens.name,
      gridCellSizeCm: gardens.gridCellSizeCm,
      gridColumns: gardens.gridColumns,
      gridRows: gardens.gridRows,
      gardenWidthM: gardens.gardenWidthM,
      gardenLengthM: gardens.gardenLengthM,
      locationLabel: gardens.locationLabel,
      locationLat: gardens.locationLat,
      locationLon: gardens.locationLon,
      rainwaterRoofAreaM2: gardens.rainwaterRoofAreaM2,
      rainwaterTankCapacityLiters: gardens.rainwaterTankCapacityLiters,
      rainwaterRunoffCoefficient: gardens.rainwaterRunoffCoefficient,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(gardens, eq(gardens.ownerId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date().toISOString())))
    .limit(1);

  if (!result) {
    return null;
  }

  return {
    user: {
      id: result.userId,
      email: result.email,
      displayName: result.displayName,
    },
    garden: {
      id: result.gardenId,
      name: result.gardenName,
      ...getGardenGrid(result),
      locationLabel: result.locationLabel,
      locationLat: result.locationLat,
      locationLon: result.locationLon,
      rainwaterRoofAreaM2: result.rainwaterRoofAreaM2,
      rainwaterTankCapacityLiters: result.rainwaterTankCapacityLiters,
      rainwaterRunoffCoefficient: result.rainwaterRunoffCoefficient,
    },
    sessionTokenHash: tokenHash,
  };
}

export async function requireAuth() {
  const context = await getAuthContext();
  if (!context) {
    throw new AuthError(401, "Bitte melde dich an.");
  }
  return context;
}

export async function clearAuthSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await getDb().delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
  }
  cookieStore.set(SESSION_COOKIE, "", {
    ...cookieOptions(new Date(0)),
    maxAge: 0,
  });
}
