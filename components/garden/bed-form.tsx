"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import {
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  BED_MAX_HEIGHT,
  BED_MIN_WIDTH,
  getBedLayoutEntries,
  getSuggestedBedLayout,
} from "@/lib/bed-layout";
import { apiRequest } from "@/lib/client-api";
import { bedInputSchema } from "@/lib/validations";
import type { BedWithPlants } from "@/types";

type BedFormValue = {
  name: string;
  color: string;
  layoutX: string;
  layoutY: string;
  layoutWidth: string;
  layoutHeight: string;
};

export function BedForm({
  bed,
  beds,
  onClose,
  onSaved,
}: {
  bed?: BedWithPlants | null;
  beds: BedWithPlants[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const layoutEntries = getBedLayoutEntries(beds);
  const initialLayout = bed
    ? layoutEntries.find((entry) => entry.bed.id === bed.id)?.layout
      ?? getSuggestedBedLayout(beds.filter((item) => item.id !== bed.id))
    : getSuggestedBedLayout(beds);
  const initial: BedFormValue = {
    name: bed?.name ?? "",
    color: bed?.color ?? "#059669",
    layoutX: String(initialLayout.layoutX),
    layoutY: String(initialLayout.layoutY),
    layoutWidth: String(initialLayout.layoutWidth),
    layoutHeight: String(initialLayout.layoutHeight),
  };
  const [form, setForm] = useState<BedFormValue>(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  function updateForm(field: keyof BedFormValue, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function requestClose() {
    if (!dirty || window.confirm("Ungespeicherte Eingaben verwerfen?")) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = bedInputSchema.safeParse({
      name: form.name,
      color: form.color,
      layoutX: Number(form.layoutX),
      layoutY: Number(form.layoutY),
      layoutWidth: Number(form.layoutWidth),
      layoutHeight: Number(form.layoutHeight),
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      setError(parsed.error.issues.find((issue) => String(issue.path[0]).startsWith("layout"))?.message ?? null);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await apiRequest("/api/beds", bed ? "PUT" : "POST", bed ? { ...parsed.data, id: bed.id } : parsed.data);
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!bed || !window.confirm(`Beet "${bed.name}" und alle enthaltenen Pflanzen löschen?`)) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await apiRequest("/api/beds", "DELETE", { id: bed.id });
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <FormDrawer open title={bed ? "Beet bearbeiten" : "Neues Beet"} description="Name, Farbe, Position und Größe für deinen Gartenplan." dirty={dirty} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={saving || deleting} className="space-y-5">
          <Field label="Name">
            <Input
              data-autofocus
              value={form.name}
              onChange={(event) => updateForm("name", event.target.value)}
              placeholder="z. B. Kräuterbeet"
              required
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "bed-name-error" : undefined}
            />
          </Field>
          {fieldErrors.name && <p id="bed-name-error" role="alert" className="-mt-3 text-sm text-terracotta">{fieldErrors.name}</p>}
          <Field label="Farbetikett">
            <Input type="color" value={form.color} onChange={(event) => updateForm("color", event.target.value)} className="h-12 p-1" />
          </Field>
          {fieldErrors.color && <p role="alert" className="text-sm text-terracotta">{fieldErrors.color}</p>}

          <fieldset className="rounded-[10px] border border-line bg-white p-4">
            <legend className="px-1 text-sm font-semibold text-forest">Position und Größe</legend>
            <p className="mb-4 text-xs leading-5 text-muted">Das Raster hat 12 Spalten. Die Werte entsprechen Rasterfeldern und sind auch ohne Ziehen bedienbar.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="Spalte X">
                <Input type="number" min={0} max={BED_GRID_COLUMNS - 1} step={1} required value={form.layoutX} onChange={(event) => updateForm("layoutX", event.target.value)} aria-invalid={Boolean(fieldErrors.layoutX)} />
              </Field>
              <Field label="Zeile Y">
                <Input type="number" min={0} max={BED_GRID_MAX_ROWS - 1} step={1} required value={form.layoutY} onChange={(event) => updateForm("layoutY", event.target.value)} aria-invalid={Boolean(fieldErrors.layoutY)} />
              </Field>
              <Field label="Breite">
                <Input type="number" min={BED_MIN_WIDTH} max={BED_GRID_COLUMNS} step={1} required value={form.layoutWidth} onChange={(event) => updateForm("layoutWidth", event.target.value)} aria-invalid={Boolean(fieldErrors.layoutWidth)} />
              </Field>
              <Field label="Höhe">
                <Input type="number" min={1} max={BED_MAX_HEIGHT} step={1} required value={form.layoutHeight} onChange={(event) => updateForm("layoutHeight", event.target.value)} aria-invalid={Boolean(fieldErrors.layoutHeight)} />
              </Field>
            </div>
          </fieldset>
        </fieldset>
        {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}
        <div className="flex flex-wrap gap-3 border-t border-line pt-5">
          <Button type="submit" disabled={saving || deleting}>{saving ? "Speichere …" : bed ? "Änderungen speichern" : "Beet anlegen"}</Button>
          <Button variant="secondary" onClick={requestClose} disabled={saving || deleting}>Abbrechen</Button>
        </div>
        {bed && (
          <div className="border-t border-line pt-5">
            <Button variant="secondary" className="text-terracotta" onClick={() => void remove()} disabled={saving || deleting}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleting ? "Lösche …" : "Beet löschen"}
            </Button>
          </div>
        )}
      </form>
    </FormDrawer>
  );
}
