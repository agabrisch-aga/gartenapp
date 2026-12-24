"use client";

import { Field, Input, Select } from "@/components/ui/form-controls";
import {
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  BED_MAX_HEIGHT,
  BED_MIN_WIDTH,
  getLayoutSize,
} from "@/lib/bed-layout";
import { formatGridLength, type LayoutFormValue } from "@/lib/garden-plan-layout";

export function LayoutFields({
  value,
  onChange,
  errors = {},
  minimumWidth = BED_MIN_WIDTH,
  maximumHeight = BED_MAX_HEIGHT,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  gridCellSizeCm,
  rotation = "0",
  onRotationChange,
}: {
  value: LayoutFormValue;
  onChange: (field: keyof LayoutFormValue, value: string) => void;
  errors?: Record<string, string>;
  minimumWidth?: number;
  maximumHeight?: number;
  gridRows?: number;
  gridColumns?: number;
  gridCellSizeCm?: number | null;
  rotation?: string;
  onRotationChange?: (value: string) => void;
}) {
  const width = Number(value.layoutWidth);
  const height = Number(value.layoutHeight);
  const size = getLayoutSize({
    layoutX: 0,
    layoutY: 0,
    layoutWidth: width,
    layoutHeight: height,
    rotation: Number(rotation),
  });
  return (
    <fieldset className="rounded-[10px] border border-line bg-white p-4">
      <legend className="px-1 text-sm font-semibold text-forest">Position und Größe</legend>
      <p className="mb-4 text-xs leading-5 text-muted">
        Das Raster hat {gridColumns} Spalten und {gridRows} Zeilen. Die Werte entsprechen Rasterfeldern und sind auch ohne Ziehen bedienbar.
        {gridCellSizeCm ? ` Ein Feld entspricht ${formatGridLength(1, gridCellSizeCm)}.` : ""}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Spalte X">
          <Input type="number" min={0} max={gridColumns - 1} step={1} required value={value.layoutX} onChange={(event) => onChange("layoutX", event.target.value)} aria-invalid={Boolean(errors.layoutX)} />
        </Field>
        <Field label="Zeile Y">
          <Input type="number" min={0} max={gridRows - 1} step={1} required value={value.layoutY} onChange={(event) => onChange("layoutY", event.target.value)} aria-invalid={Boolean(errors.layoutY)} />
        </Field>
        <Field label="Breite">
          <Input type="number" min={minimumWidth} max={gridColumns} step={1} required value={value.layoutWidth} onChange={(event) => onChange("layoutWidth", event.target.value)} aria-invalid={Boolean(errors.layoutWidth)} />
        </Field>
        <Field label="Höhe">
          <Input type="number" min={1} max={Math.min(maximumHeight, gridRows)} step={1} required value={value.layoutHeight} onChange={(event) => onChange("layoutHeight", event.target.value)} aria-invalid={Boolean(errors.layoutHeight)} />
        </Field>
      </div>
      {onRotationChange && (
        <div className="mt-4">
          <Field label="Drehung">
            <Select value={rotation} onChange={(event) => onRotationChange(event.target.value)} aria-invalid={Boolean(errors.rotation)}>
              <option value="0">0°</option>
              <option value="90">90°</option>
              <option value="180">180°</option>
              <option value="270">270°</option>
            </Select>
          </Field>
          {errors.rotation && <p role="alert" className="mt-2 text-sm text-terracotta">{errors.rotation}</p>}
        </div>
      )}
      {Number.isFinite(size.width) && Number.isFinite(size.height) && size.width > 0 && size.height > 0 && (
        <p className="mt-3 text-xs text-muted">
          Aktuell belegt: {formatGridLength(size.width, gridCellSizeCm)} × {formatGridLength(size.height, gridCellSizeCm)}
        </p>
      )}
    </fieldset>
  );
}
