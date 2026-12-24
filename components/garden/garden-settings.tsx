"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { DEFAULT_GRID_COLUMNS, DEFAULT_GRID_ROWS, MAX_GRID_COLUMNS, MAX_GRID_ROWS } from "@/lib/bed-layout";
import { GRID_CELL_SIZE_CM, formatCentimeters, formatMeters, getGardenGrid } from "@/lib/garden-grid";

export function GardenSettings({ onSaved }: { onSaved?: () => void }) {
  const { garden, refresh } = useAuth();
  const [width, setWidth] = useState(garden?.gardenWidthM?.toString() ?? "");
  const [length, setLength] = useState(garden?.gardenLengthM?.toString() ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const hasDimensions = width.trim() !== "" && length.trim() !== "";
  const numericWidth = Number(width);
  const numericLength = Number(length);
  const preview = hasDimensions && Number.isFinite(numericWidth) && Number.isFinite(numericLength)
    && numericWidth > 0 && numericLength > 0
    ? getGardenGrid({
      gridCellSizeCm: GRID_CELL_SIZE_CM,
      gardenWidthM: numericWidth,
      gardenLengthM: numericLength,
    })
    : null;
  const previewValid = preview
    && preview.gridColumns >= 1
    && preview.gridColumns <= MAX_GRID_COLUMNS
    && preview.gridRows >= 1
    && preview.gridRows <= MAX_GRID_ROWS;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await apiRequest("/api/garden", "PUT", {
        gridCellSizeCm: GRID_CELL_SIZE_CM,
        gardenWidthM: width ? Number(width) : null,
        gardenLengthM: length ? Number(length) : null,
      });
      await refresh();
      onSaved?.();
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Garten-Einstellungen konnten nicht gespeichert werden.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="rounded-[10px] border border-line bg-white p-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-forest">Plan-Einstellungen und Gartengröße</summary>
      <form onSubmit={handleSubmit} className="mt-4 grid items-end gap-3 sm:grid-cols-2">
        <Field label="Gartenbreite in Metern (optional)">
          <Input type="number" min={0.25} max={25} step={0.01} value={width} onChange={(event) => setWidth(event.target.value)} placeholder="z. B. 12,5" disabled={saving} />
        </Field>
        <Field label="Gartenlänge in Metern (optional)">
          <Input type="number" min={0.25} max={200} step={0.01} value={length} onChange={(event) => setLength(event.target.value)} placeholder="z. B. 12" disabled={saving} />
        </Field>
        <Button type="submit" variant="secondary" className="sm:col-span-2 sm:justify-self-start" disabled={saving || Boolean(preview && !previewValid)}>{saving ? "Speichere …" : "Garten-Einstellungen speichern"}</Button>
      </form>
      <p className="mt-3 text-xs leading-5 text-muted">
        Jedes Kästchen ist fest {formatCentimeters(GRID_CELL_SIZE_CM)} × {formatCentimeters(GRID_CELL_SIZE_CM)} groß. Die Spaltenzahl ergibt sich aus der gerundeten Gartenbreite ÷ 0,25 m, die Zeilenzahl aus der gerundeten Gartenlänge ÷ 0,25 m. Bei 12,5 m Breite entstehen so 50 Spalten. Nicht ganzzahlige Maße werden auf ganze Kästchen gerundet; die effektiven Maße stehen in der Vorschau.
      </p>
      <p className="mt-2 text-xs leading-5 text-muted">
        Ohne Gartenmaße bleibt das gespeicherte Raster mit {garden?.gridColumns ?? DEFAULT_GRID_COLUMNS} Spalten und {garden?.gridRows ?? DEFAULT_GRID_ROWS} Zeilen bei ebenfalls {formatCentimeters(GRID_CELL_SIZE_CM)} pro Kästchen erhalten.
      </p>
      {preview && previewValid && (
        <div className="mt-3 rounded-[8px] bg-sage-light p-3 text-sm text-forest" role="status">
          <p>Vorschau: {preview.gridColumns} × {preview.gridRows} Felder · 1 Feld = {formatCentimeters(preview.gridCellSizeCm)} × {formatCentimeters(preview.gridCellSizeCm)}</p>
          <p className="mt-1 text-xs">
            Gewünscht: {formatMeters(numericWidth)} × {formatMeters(numericLength)} · effektiv: {formatMeters(preview.effectiveGardenWidthM ?? 0)} × {formatMeters(preview.effectiveGardenLengthM ?? 0)}
          </p>
        </div>
      )}
      {preview && !previewValid && <p role="alert" className="mt-3 text-sm text-terracotta">Die Maße ergeben höchstens {MAX_GRID_COLUMNS} Spalten und {MAX_GRID_ROWS} Zeilen.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-terracotta">{error}</p>}
      {saved && !error && <p role="status" className="mt-3 text-sm text-forest">Garten-Einstellungen gespeichert.</p>}
    </details>
  );
}
