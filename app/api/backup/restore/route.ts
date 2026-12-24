import { sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { createBackupPreview, gardenBackupSchema, normalizeGardenBackup, type GardenBackup } from "@/lib/garden-backup";
import {
  BackupRequestError,
  readSnapshot,
  restoreBackup,
} from "@/lib/garden-backup-restore";
import { getGardenGrid } from "@/lib/garden-grid";
import { requireGarden } from "@/lib/garden-access";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export const dynamic = "force-dynamic";

const MAX_BACKUP_CHARS = 5_000_000;

const restoreRequestSchema = z.object({
  action: z.enum(["preview", "restore"]),
  backup: gardenBackupSchema,
  applySettings: z.boolean().optional().default(false),
  confirmed: z.boolean().optional(),
});

async function readRequestJson(request: NextRequest): Promise<unknown> {
  const raw = await request.text();
  if (raw.length > MAX_BACKUP_CHARS) {
    throw new BackupRequestError("Die Backup-Datei ist größer als 5 MB.");
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new BackupRequestError("Die Backup-Datei enthält kein gültiges JSON.");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const body = restoreRequestSchema.parse(await readRequestJson(request));
    let backup: GardenBackup;
    try {
      backup = normalizeGardenBackup(body.backup);
    } catch (error) {
      throw new BackupRequestError(error instanceof Error ? error.message : "Das Backup-Raster konnte nicht umgerechnet werden.");
    }
    const targetGrid = body.applySettings ? getGardenGrid(backup.garden) : auth.garden;

    if (body.action === "preview") {
      const snapshot = await readSnapshot(getDb(), auth, targetGrid.gridRows, targetGrid.gridColumns);
      const preview = createBackupPreview(backup, snapshot.existing, targetGrid.gridRows, targetGrid.gridColumns);
      return NextResponse.json({
        preview,
        exportedAt: backup.exportedAt,
        gardenName: backup.garden.name,
        targetGridRows: targetGrid.gridRows,
        targetGridColumns: targetGrid.gridColumns,
      });
    }

    if (body.confirmed !== true) {
      throw new BackupRequestError("Bitte bestätige die Wiederherstellung ausdrücklich.");
    }
    const result = await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${auth.garden.id}))`);
      return restoreBackup(tx, auth, backup, body.applySettings);
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof BackupRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      const path = issue?.path.join(".");
      return NextResponse.json({
        error: `${path ? `${path}: ` : ""}${issue?.message ?? "Das Backup ist nicht gültig."}`,
      }, { status: 400 });
    }
    return errorResponse(error);
  }
}
