"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { LayoutFields } from "@/components/garden/layout-fields";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import { BED_DEFAULT_HEIGHT, BED_DEFAULT_WIDTH, BED_GRID_COLUMNS, BED_GRID_MAX_ROWS, findAvailableBedLayout, getBedRotation } from "@/lib/bed-layout";
import { apiRequest } from "@/lib/client-api";
import {
  getGardenPlanEntries,
  layoutFormValueToLayout,
  layoutToFormValue,
  type LayoutFormValue,
} from "@/lib/garden-plan-layout";
import { bedInputSchema, getGardenLayoutRowsError } from "@/lib/validations";
import type { BedWithPlants, GardenPath } from "@/types";
import type { GardenFormSaveResult } from "@/lib/garden-plan-history";
import type { BedLayout } from "@/lib/bed-layout";

type BedFormValue = LayoutFormValue & {
  name: string;
  color: string;
  rotation: string;
  sunExposure: string;
  soilMoisture: string;
  soilType: string;
};

export function BedForm({
  bed,
  beds,
  paths = [],
  gridCellSizeCm,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  initialLayout,
  onClose,
  onSaved,
}: {
  bed?: BedWithPlants | null;
  beds: BedWithPlants[];
  paths?: GardenPath[];
  gridCellSizeCm?: number | null;
  gridRows?: number;
  gridColumns?: number;
  initialLayout?: BedLayout;
  onClose: () => void;
  onSaved: (result: GardenFormSaveResult) => Promise<void>;
}) {
  const layoutEntries = getGardenPlanEntries(beds, paths, gridRows, gridColumns);
  const currentEntry = bed
    ? layoutEntries.find((entry) => entry.bed.elementType === "bed" && entry.bed.source.id === bed.id)
    : undefined;
  const formInitialLayout = currentEntry?.layout ?? initialLayout ?? findAvailableBedLayout(
    layoutEntries
      .filter((entry) => !bed || entry.bed.source.id !== bed.id)
      .map((entry) => entry.layout),
    BED_DEFAULT_WIDTH,
    BED_DEFAULT_HEIGHT,
    gridRows,
    gridColumns,
  );
  const initial: BedFormValue = {
    name: bed?.name ?? "",
    color: bed?.color ?? "#059669",
    rotation: String(getBedRotation(formInitialLayout)),
    sunExposure: bed?.sunExposure ?? "",
    soilMoisture: bed?.soilMoisture ?? "",
    soilType: bed?.soilType ?? "",
    ...layoutToFormValue(formInitialLayout),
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
      sunExposure: form.sunExposure || null,
      soilMoisture: form.soilMoisture || null,
      soilType: form.soilType || null,
      ...layoutFormValueToLayout(form),
      rotation: Number(form.rotation),
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      setError(parsed.error.issues.find((issue) => {
        const field = String(issue.path[0]);
        return field.startsWith("layout") || field === "rotation";
      })?.message ?? null);
      return;
    }
    const rowsError = getGardenLayoutRowsError(parsed.data, gridRows, gridColumns);
    if (rowsError) {
      setError(rowsError);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const saved = await apiRequest("/api/beds", bed ? "PUT" : "POST", bed ? { ...parsed.data, id: bed.id } : parsed.data) as { id: string };
      await onSaved(bed ? { action: "update" } : {
        action: "create",
        snapshot: { elementType: "bed", element: { ...parsed.data, id: saved.id }, plants: [] },
      });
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
      await onSaved({ action: "delete" });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <FormDrawer open title={bed ? "Beet bearbeiten" : "Neues Beet"} description="Name, Standort, Position und Größe für deinen Gartenplan." dirty={dirty} onClose={onClose}>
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

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sonne">
              <Select value={form.sunExposure} onChange={(event) => updateForm("sunExposure", event.target.value)}>
                <option value="">Keine Angabe</option>
                <option value="sonnig">Sonnig</option>
                <option value="halbschattig">Halbschattig</option>
                <option value="schattig">Schattig</option>
              </Select>
            </Field>
            <Field label="Bodenfeuchte">
              <Select value={form.soilMoisture} onChange={(event) => updateForm("soilMoisture", event.target.value)}>
                <option value="">Keine Angabe</option>
                <option value="trocken">Eher trocken</option>
                <option value="normal">Normal</option>
                <option value="feucht">Feucht</option>
                <option value="nass">Nass / Staunässe</option>
              </Select>
            </Field>
          </div>
          <Field label="Bodenart (optional)">
            <Input value={form.soilType} onChange={(event) => updateForm("soilType", event.target.value)} placeholder="z. B. lehmig oder sandig" maxLength={100} />
          </Field>

          <LayoutFields
            value={form}
            onChange={updateForm}
            errors={fieldErrors}
            gridRows={gridRows}
            gridColumns={gridColumns}
            gridCellSizeCm={gridCellSizeCm}
            rotation={form.rotation}
            onRotationChange={(value) => updateForm("rotation", value)}
          />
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
