import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth-error";

export function errorResponse(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben." },
      { status: 400 },
    );
  }

  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (code === "23503") {
      return NextResponse.json(
        { error: "Verknüpfte Daten sind nicht vorhanden." },
        { status: 400 },
      );
    }
  }

  return NextResponse.json({ error: "Interner Serverfehler." }, { status: 500 });
}
