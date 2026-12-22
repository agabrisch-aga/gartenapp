import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, requireAuth } from "@/lib/auth";
import { apiKeyUpdateSchema } from "@/lib/auth-validation";
import { assertAuthRateLimit } from "@/lib/auth-route";
import { errorResponse } from "@/lib/http";
import {
  deleteUserApiKey,
  getUserSecretStatus,
  saveUserApiKey,
} from "@/lib/user-secrets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth();
    return NextResponse.json(await getUserSecretStatus(auth.user.id));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const auth = await requireAuth();
    assertAuthRateLimit(request, `api-key:${auth.user.id}`, 10);
    const data = apiKeyUpdateSchema.parse(await request.json());
    await saveUserApiKey(auth.user.id, data.apiKey);
    return NextResponse.json(await getUserSecretStatus(auth.user.id));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const auth = await requireAuth();
    await deleteUserApiKey(auth.user.id);
    return NextResponse.json({ configured: false });
  } catch (error) {
    return errorResponse(error);
  }
}
