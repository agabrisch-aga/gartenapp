"use client";

import { Field, Input } from "@/components/ui/form-controls";
import {
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  BED_MAX_HEIGHT,
  BED_MIN_WIDTH,
} from "@/lib/bed-layout";
import { formatGridLength, type LayoutFormValue } from "@/lib/garden-plan-layout";

export function LayoutFields({
  value,
  onChange,
  errors = {},
  minimumWidth = BED_MIN_WIDTH,
  gridCellSizeCm,
}: {
  value: LayoutFormValue;
  onChange: (field: keyof LayoutFormValue, value: string) => void;
  errors?: Record<string, string>;
  minimumWidth?: number;
  gridCellSizeCm?: number | null;
}) {
  const width = Number(value.layoutWidth);
  const height = Number(value.layoutHeight);
  return (
    <fieldset className="rounded-[10px] border border-line bg-white p-4">
      <legend className="px-1 text-sm font-semibold text-forest">Position und Größe</legend>
      <p className="mb-4 text-xs leading-5 text-muted">
        Das Raster hat 12 Spalten. Die Werte entsprechen Rasterfeldern und sind auch ohne Ziehen bedienbar.
        {gridCellSizeCm ? ` Ein Feld entspricht ${gridCellSizeCm} cm.` : ""}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Spalte X">
          <Input type="number" min={0} max={BED_GRID_COLUMNS - 1} step={1} required value={value.layoutX} onChange={(event) => onChange("layoutX", event.target.value)} aria-invalid={Boolean(errors.layoutX)} />
        </Field>
        <Field label="Zeile Y">
          <Input type="number" min={0} max={BED_GRID_MAX_ROWS - 1} step={1} required value={value.layoutY} onChange={(event) => onChange("layoutY", event.target.value)} aria-invalid={Boolean(errors.layoutY)} />
        </Field>
        <Field label="Breite">
          <Input type="number" min={minimumWidth} max={BED_GRID_COLUMNS} step={1} required value={value.layoutWidth} onChange={(event) => onChange("layoutWidth", event.target.value)} aria-invalid={Boolean(errors.layoutWidth)} />
        </Field>
        <Field label="Höhe">
          <Input type="number" min={1} max={BED_MAX_HEIGHT} step={1} required value={value.layoutHeight} onChange={(event) => onChange("layoutHeight", event.target.value)} aria-invalid={Boolean(errors.layoutHeight)} />
        </Field>
      </div>
      {Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0 && (
        <p className="mt-3 text-xs text-muted">Aktuell: {formatGridLength(width, gridCellSizeCm)} × {formatGridLength(height, gridCellSizeCm)}</p>
      )}
    </fieldset>
  );
}
