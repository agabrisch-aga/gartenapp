import { z } from "zod";
import {
  BED_GRID_COLUMNS,
  MAX_GRID_COLUMNS,
  MAX_GRID_ROWS,
  BED_MAX_HEIGHT,
  BED_MIN_WIDTH,
  PATH_MAX_HEIGHT,
  PATH_MIN_WIDTH,
  rectanglesOverlap,
  type BedLayout,
} from "./bed-layout";

const confidenceSchema = z.enum(["hoch", "mittel", "niedrig"]);

export const photoPlanPlantSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  name: z.string().trim().min(1, "Pflanzenname ist erforderlich.").max(100),
  emoji: z.string().trim().min(1).max(8).default("🌱"),
});

export const photoPlanElementSchema = z.object({
  id: z.string().trim().min(1).max(100),
  elementType: z.enum(["bed", "path"]),
  name: z.string().trim().min(1, "Name ist erforderlich.").max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#059669"),
  surface: z.enum(["erde", "kies", "rasen", "pflaster"]).default("erde"),
  layoutX: z.number().int().min(0).max(MAX_GRID_COLUMNS - 1),
  layoutY: z.number().int().min(0).max(MAX_GRID_ROWS - 1),
  layoutWidth: z.number().int().min(1).max(MAX_GRID_COLUMNS),
  layoutHeight: z.number().int().min(1).max(BED_MAX_HEIGHT),
  confidence: confidenceSchema.default("mittel"),
  note: z.string().trim().max(500).optional().nullable(),
  plants: z.array(photoPlanPlantSchema).max(20).default([]),
}).superRefine((element, context) => {
  const minimumWidth = element.elementType === "bed" ? BED_MIN_WIDTH : PATH_MIN_WIDTH;
  const maximumHeight = element.elementType === "bed" ? BED_MAX_HEIGHT : PATH_MAX_HEIGHT;
  if (element.layoutWidth < minimumWidth) {
    context.addIssue({
      code: "custom",
      message: `Die Breite muss mindestens ${minimumWidth} Rasterfelder betragen.`,
      path: ["layoutWidth"],
    });
  }
  if (element.layoutHeight > maximumHeight) {
    context.addIssue({
      code: "custom",
      message: `Die Höhe darf höchstens ${maximumHeight} Rasterfelder betragen.`,
      path: ["layoutHeight"],
    });
  }
  if (element.layoutX + element.layoutWidth > MAX_GRID_COLUMNS) {
    context.addIssue({ code: "custom", message: "Das Element ragt rechts über das Raster hinaus.", path: ["layoutWidth"] });
  }
  if (element.layoutY + element.layoutHeight > MAX_GRID_ROWS) {
    context.addIssue({ code: "custom", message: "Das Element ragt unten über das Raster hinaus.", path: ["layoutHeight"] });
  }
  if (element.elementType === "path" && element.plants.length > 0) {
    context.addIssue({ code: "custom", message: "Ein Weg kann keine Pflanzen enthalten.", path: ["plants"] });
  }
});

export const photoPlanSchema = z.object({
  version: z.literal(1),
  summary: z.string().trim().max(500).default(""),
  warnings: z.array(z.string().trim().max(300)).max(20).default([]),
  scaleConfidence: confidenceSchema.default("niedrig"),
  elements: z.array(photoPlanElementSchema).min(1).max(50),
}).superRefine((plan, context) => {
  const ids = plan.elements.map((element) => element.id);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: "custom", message: "Element-IDs müssen eindeutig sein.", path: ["elements"] });
  }
});

export const photoPlanImportSchema = z.object({
  plan: photoPlanSchema,
  selected: z.array(z.string().trim().min(1).max(100)).min(1).max(50),
}).superRefine((input, context) => {
  const ids = new Set(input.plan.elements.map((element) => element.id));
  if (new Set(input.selected).size !== input.selected.length || input.selected.some((id) => !ids.has(id))) {
    context.addIssue({ code: "custom", message: "Die Auswahl enthält unbekannte oder doppelte Elemente.", path: ["selected"] });
  }
});

export type PhotoPlan = z.infer<typeof photoPlanSchema>;
export type PhotoPlanElement = z.infer<typeof photoPlanElementSchema>;
export type PhotoPlanPlant = z.infer<typeof photoPlanPlantSchema>;

export function photoElementToLayout(element: PhotoPlanElement): BedLayout {
  return {
    layoutX: element.layoutX,
    layoutY: element.layoutY,
    layoutWidth: element.layoutWidth,
    layoutHeight: element.layoutHeight,
  };
}

export function getPhotoPlanGridError(
  plan: PhotoPlan,
  gridRows: number,
  gridColumns: number,
  selectedIds?: ReadonlySet<string>,
) {
  const columnElement = plan.elements.find((item) => (
    (!selectedIds || selectedIds.has(item.id))
    && item.layoutX + item.layoutWidth > gridColumns
  ));
  if (columnElement) {
    return `Das Element „${columnElement.name}“ ragt rechts über das Raster mit ${gridColumns} Spalten hinaus.`;
  }
  const rowElement = plan.elements.find((item) => (
    (!selectedIds || selectedIds.has(item.id))
    && item.layoutY + item.layoutHeight > gridRows
  ));
  return rowElement
    ? `Das Element „${rowElement.name}“ ragt unten über das Raster mit ${gridRows} Zeilen hinaus.`
    : null;
}

export function getPhotoPlanRowsError(
  plan: PhotoPlan,
  gridRows: number,
  selectedIds?: ReadonlySet<string>,
) {
  return getPhotoPlanGridError(plan, gridRows, BED_GRID_COLUMNS, selectedIds);
}

export function findPhotoPlanCollisions(plan: PhotoPlan, selectedIds?: ReadonlySet<string>) {
  const elements = plan.elements.filter((element) => !selectedIds || selectedIds.has(element.id));
  const collisions: Array<{ aId: string; bId: string }> = [];
  for (let index = 0; index < elements.length; index += 1) {
    for (let other = index + 1; other < elements.length; other += 1) {
      if (rectanglesOverlap(photoElementToLayout(elements[index]), photoElementToLayout(elements[other]))) {
        collisions.push({ aId: elements[index].id, bId: elements[other].id });
      }
    }
  }
  return collisions;
}
