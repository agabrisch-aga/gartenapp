"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { formatCentimeters, formatMeters, getGardenGrid } from "@/lib/garden-grid";

export function GardenSettings({ onSaved }: { onSaved?: () => void }) {
  const { garden, refresh } = useAuth();
  const [width, setWidth] = useState(garden?.gardenWidthM?.toString() ?? "");
  const [length, setLength] = useState(garden?.gardenLengthM?.toString() ?? "");
  const [manualScale, setManualScale] = useState(garden?.manualGridCellSizeCm?.toString() ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const hasDimensions = width.trim() !== "" && length.trim() !== "";
  const numericWidth = Number(width);
  const numericLength = Number(length);
  const preview = hasDimensions && Number.isFinite(numericWidth) && Number.isFinite(numericLength)
    && numericWidth > 0 && numericLength > 0
    ? getGardenGrid({
      gridCellSizeCm: manualScale ? Number(manualScale) : null,
      gardenWidthM: numericWidth,
      gardenLengthM: numericLength,
    })
    : null;
  const previewValid = preview
    && preview.gridCellSizeCm !== null
    && preview.gridCellSizeCm >= 5
    && preview.gridCellSizeCm <= 200
    && preview.gridRows >= 1
    && preview.gridRows <= 100;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await apiRequest("/api/garden", "PUT", {
        gridCellSizeCm: manualScale ? Number(manualScale) : null,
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
      <form onSubmit={handleSubmit} className="mt-4 grid items-end gap-3 sm:grid-cols-3">
        <Field label="Gartenbreite in Metern (optional)">
          <Input type="number" min={0.6} max={24} step={0.1} value={width} onChange={(event) => setWidth(event.target.value)} placeholder="z. B. 6" disabled={saving} />
        </Field>
        <Field label="Gartenlänge in Metern (optional)">
          <Input type="number" min={0.01} step={0.01} value={length} onChange={(event) => setLength(event.target.value)} placeholder="z. B. 12" disabled={saving} />
        </Field>
        <Field label="Manueller Maßstab in cm (optional)">
          <Input type="number" min={5} max={200} step={1} value={manualScale} onChange={(event) => setManualScale(event.target.value)} placeholder="z. B. 25" disabled={saving || hasDimensions} />
        </Field>
        <Button type="submit" variant="secondary" className="sm:col-span-3 sm:justify-self-start" disabled={saving}>{saving ? "Speichere …" : "Garten-Einstellungen speichern"}</Button>
      </form>
      <p className="mt-3 text-xs leading-5 text-muted">
        Mit Breite und Länge wird die Feldgröße aus der Breite ÷ 12 berechnet. Die Zeilenzahl wird gerundet; die effektive Länge siehst du in der Vorschau. Ohne Gartenmaße gilt der manuelle Maßstab. Dieser wird nicht automatisch geschätzt.
      </p>
      {hasDimensions && <p className="mt-2 text-xs leading-5 text-muted">Der manuelle Maßstab ist während der Meter-Berechnung deaktiviert, bleibt aber für einen späteren Wechsel erhalten.</p>}
      {preview && previewValid && preview.gridCellSizeCm !== null && (
        <div className="mt-3 rounded-[8px] bg-sage-light p-3 text-sm text-forest" role="status">
          <p>Vorschau: 12 × {preview.gridRows} Felder · 1 Feld = {formatCentimeters(preview.gridCellSizeCm)}</p>
          <p className="mt-1 text-xs">
            Gewünscht: {formatMeters(numericWidth)} × {formatMeters(numericLength)} · effektiv: {formatMeters(preview.effectiveGardenWidthM ?? 0)} × {formatMeters(preview.effectiveGardenLengthM ?? 0)}
          </p>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-terracotta">{error}</p>}
      {saved && !error && <p role="status" className="mt-3 text-sm text-forest">Garten-Einstellungen gespeichert.</p>}
    </details>
  );
}
