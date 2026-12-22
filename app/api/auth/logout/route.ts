import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, clearAuthSession } from "@/lib/auth";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await clearAuthSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
