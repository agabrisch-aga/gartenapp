import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { AuthError } from "./auth-error";

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) {
    return;
  }

  try {
    if (new URL(origin).origin !== request.nextUrl.origin) {
      throw new AuthError(403, "Ungültige Anfrage-Herkunft.");
    }
  } catch (error) {
    if (error instanceof AuthError) {
      throw error;
    }
    throw new AuthError(403, "Ungültige Anfrage-Herkunft.");
  }
}
