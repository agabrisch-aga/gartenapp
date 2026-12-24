import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { beds, plants, seeds } from "@/db/schema";
import { assertSameOrigin, requireAuth } from "@/lib/auth";
import { AuthError } from "@/lib/auth-error";
import { getDb } from "@/lib/db";

export async function requireGarden(request?: NextRequest) {
  if (request) {
    assertSameOrigin(request);
  }
  return requireAuth();
}

export async function assertGardenBed(gardenId: string, bedId: string) {
  const [bed] = await getDb()
    .select({ id: beds.id })
    .from(beds)
    .where(and(eq(beds.id, bedId), eq(beds.gardenId, gardenId)))
    .limit(1);
  if (!bed) {
    throw new AuthError(400, "Das ausgewählte Beet wurde nicht gefunden.");
  }
}

export async function assertGardenSeed(gardenId: string, seedId: string | null) {
  if (!seedId) {
    return;
  }
  const [seed] = await getDb()
    .select({ id: seeds.id })
    .from(seeds)
    .where(and(eq(seeds.id, seedId), eq(seeds.gardenId, gardenId)))
    .limit(1);
  if (!seed) {
    throw new AuthError(400, "Das ausgewählte Saatgut wurde nicht gefunden.");
  }
}

export async function assertGardenPlant(gardenId: string, plantId: string | null) {
  if (!plantId) {
    return;
  }
  const [plant] = await getDb()
    .select({ id: plants.id })
    .from(plants)
    .where(and(eq(plants.id, plantId), eq(plants.gardenId, gardenId)))
    .limit(1);
  if (!plant) {
    throw new AuthError(400, "Die ausgewählte Pflanze wurde nicht gefunden.");
  }
}
