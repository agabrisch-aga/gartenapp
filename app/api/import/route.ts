import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { beds, plants, reminders, seeds } from "@/db/schema";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import {
  createGardenPlanPreview,
  getSelectedGardenPlanItems,
  gardenPlanSchema,
  resolveGardenPlan,
} from "@/lib/garden-plan";
import type {
  ExistingGardenData,
  GardenPlanCounts,
  GardenPlanImportResult,
} from "@/lib/garden-plan";
import { errorResponse } from "@/lib/http";

export const dynamic = "force-dynamic";

const MAX_IMPORT_CHARS = 1_000_000;

const importRequestSchema = z.object({
  action: z.enum(["preview", "import"]),
  plan: gardenPlanSchema,
  selected: z.array(z.string().max(100)).max(5000).optional(),
});

class ImportRequestError extends Error {}

type GardenDb = Pick<ReturnType<typeof getDb>, "query" | "select" | "insert">;

async function readRequestJson(request: NextRequest): Promise<unknown> {
  const raw = await request.text();
  if (raw.length > MAX_IMPORT_CHARS) {
    throw new ImportRequestError("Die Importdatei ist größer als 1 MB.");
  }

  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new ImportRequestError("Die Importdatei enthält kein gültiges JSON.");
  }
}

async function readExistingGardenData(db: GardenDb, gardenId: string): Promise<ExistingGardenData> {
  const bedRows = await db.query.beds.findMany({
    where: eq(beds.gardenId, gardenId),
    with: { plants: true },
    orderBy: [asc(beds.name), asc(beds.createdAt)],
  });
  const reminderRows = await db
    .select({ title: reminders.title, date: reminders.date, type: reminders.type })
    .from(reminders)
    .where(eq(reminders.gardenId, gardenId));
  const seedRows = await db
    .select({ name: seeds.name, expiry: seeds.expiry, location: seeds.location, category: seeds.category, variety: seeds.variety })
    .from(seeds)
    .where(eq(seeds.gardenId, gardenId));

  return {
    beds: bedRows.map((bed) => ({
      id: bed.id,
      name: bed.name,
      plants: bed.plants.map((plant) => ({ name: plant.name, planted: plant.planted, category: plant.category, variety: plant.variety })),
    })),
    reminders: reminderRows,
    seeds: seedRows,
  };
}

function getInsertedTotal(counts: GardenPlanCounts) {
  return counts.beds + counts.plants + counts.reminders + counts.seeds;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const body = importRequestSchema.parse(await readRequestJson(request));

    if (body.action === "preview") {
      const existing = await readExistingGardenData(getDb(), auth.garden.id);
      return NextResponse.json({
        plan: body.plan,
        preview: createGardenPlanPreview(body.plan, existing),
      });
    }

    const selected = new Set(body.selected ?? []);
    const result = await getDb().transaction(async (tx): Promise<GardenPlanImportResult> => {
      const existing = await readExistingGardenData(tx, auth.garden.id);
      const resolved = resolveGardenPlan(body.plan, existing);
      const bedIds = new Map<string, string>();
      const inserted: GardenPlanCounts = { beds: 0, plants: 0, reminders: 0, seeds: 0 };
      let reusedBeds = 0;

      for (const item of resolved.items) {
        if (item.kind !== "bed" || item.duplicate === "file" || !selected.has(item.key)) {
          continue;
        }

        if (item.existingBedId) {
          bedIds.set(item.key, item.existingBedId);
          reusedBeds += 1;
          continue;
        }

        const bed = body.plan.beds[item.bedIndex];
        if (!bed) {
          throw new ImportRequestError("Ein ausgewählten Beet wurde nicht gefunden.");
        }
        const [created] = await tx
          .insert(beds)
          .values({ name: bed.name, color: bed.color, gardenId: auth.garden.id })
          .returning({ id: beds.id });
        if (!created) {
          throw new Error("Beet konnte nicht angelegt werden.");
        }
        bedIds.set(item.key, created.id);
        inserted.beds += 1;
      }

      const selectedItems = getSelectedGardenPlanItems(resolved.items, selected);
      for (const item of selectedItems) {
        if (item.kind === "bed") {
          continue;
        }

        if (item.kind === "plant") {
          const bedId = item.parentKey ? bedIds.get(item.parentKey) : null;
          if (!bedId) {
            continue;
          }
          const plant = body.plan.beds[item.bedIndex]?.plants[item.itemIndex];
          if (!plant) {
            throw new ImportRequestError("Eine ausgewählte Pflanze wurde nicht gefunden.");
          }
          await tx.insert(plants).values({
            gardenId: auth.garden.id,
            name: plant.name,
            emoji: plant.emoji,
            bedId,
            planted: plant.planted,
            bedUntil: plant.bedUntil ?? null,
            harvestStart: plant.harvestStart ?? null,
            harvestEnd: plant.harvestEnd ?? null,
            waterNeeds: plant.waterNeeds,
            status: plant.status,
            sunNeed: plant.sunNeed ?? null,
            height: plant.height ?? null,
            spacing: plant.spacing ?? null,
            companion: plant.companion ?? null,
            category: plant.category ?? null,
            variety: plant.variety ?? null,
          });
          inserted.plants += 1;
          continue;
        }

        if (item.kind === "reminder") {
          const reminder = body.plan.reminders[item.itemIndex];
          if (!reminder) {
            throw new ImportRequestError("Eine ausgewählte Erinnerung wurde nicht gefunden.");
          }
          await tx.insert(reminders).values({
            gardenId: auth.garden.id,
            title: reminder.title,
            date: reminder.date,
            type: reminder.type,
            priority: reminder.priority,
            done: false,
          });
          inserted.reminders += 1;
          continue;
        }

        const seed = body.plan.seeds[item.itemIndex];
        if (!seed) {
          throw new ImportRequestError("Ein ausgewählter Saatgut-Eintrag wurde nicht gefunden.");
        }
        await tx.insert(seeds).values({
          gardenId: auth.garden.id,
          name: seed.name,
          category: seed.category ?? null,
          variety: seed.variety ?? null,
          quantity: seed.quantity,
          expiry: seed.expiry ?? null,
          location: seed.location ?? null,
        });
        inserted.seeds += 1;
      }

      if (getInsertedTotal(inserted) === 0) {
        throw new ImportRequestError("Keine neuen Einträge ausgewählt.");
      }

      return {
        inserted,
        reusedBeds,
        skippedDuplicates: resolved.items.filter(
          (item) =>
            item.duplicate !== null && !(item.kind === "bed" && item.duplicate === "existing"),
        ).length,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ImportRequestError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      const path = issue?.path.join(".");
      return NextResponse.json(
        {
          error: `${path ? `${path}: ` : ""}${issue?.message ?? "Der Gartenplan ist nicht gültig."}`,
        },
        { status: 400 },
      );
    }
    return errorResponse(error);
  }
}
