import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { getUserSecretStatus } from "@/lib/user-secrets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth();
    const apiKey = await getUserSecretStatus(auth.user.id);
    return NextResponse.json({ user: auth.user, garden: auth.garden, apiKey });
  } catch (error) {
    return errorResponse(error);
  }
}
