"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { LayoutFields } from "@/components/garden/layout-fields";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import { BED_GRID_COLUMNS, BED_GRID_MAX_ROWS, findAvailableBedLayout, PATH_MAX_HEIGHT, PATH_MIN_WIDTH } from "@/lib/bed-layout";
import { apiRequest } from "@/lib/client-api";
import {
  getGardenPlanEntries,
  layoutFormValueToLayout,
  layoutToFormValue,
  type LayoutFormValue,
} from "@/lib/garden-plan-layout";
import { getGardenLayoutRowsError, pathElementInputSchema } from "@/lib/validations";
import type { BedWithPlants, GardenPath } from "@/types";
import type { GardenFormSaveResult } from "@/lib/garden-plan-history";
import type { BedLayout } from "@/lib/bed-layout";

type PathFormValue = LayoutFormValue & {
  name: string;
  surface: string;
};

export function PathForm({
  path,
  beds,
  paths,
  gridCellSizeCm,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  initialLayout,
  onClose,
  onSaved,
}: {
  path?: GardenPath | null;
  beds: BedWithPlants[];
  paths: GardenPath[];
  gridCellSizeCm?: number | null;
  gridRows?: number;
  gridColumns?: number;
  initialLayout?: BedLayout;
  onClose: () => void;
  onSaved: (result: GardenFormSaveResult) => Promise<void>;
}) {
  const layoutEntries = getGardenPlanEntries(beds, paths, gridRows, gridColumns);
  const currentEntry = path
    ? layoutEntries.find((entry) => entry.bed.elementType === "path" && entry.bed.source.id === path.id)
    : undefined;
  const formInitialLayout = currentEntry?.layout ?? initialLayout ?? findAvailableBedLayout(
    layoutEntries
      .filter((entry) => !path || entry.bed.source.id !== path.id)
      .map((entry) => entry.layout),
    2,
    1,
    gridRows,
    gridColumns,
  );
  const initial: PathFormValue = {
    name: path?.name ?? "",
    surface: path?.surface ?? "erde",
    ...layoutToFormValue(formInitialLayout),
  };
  const [form, setForm] = useState<PathFormValue>(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  function updateForm(field: keyof PathFormValue, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function requestClose() {
    if (!dirty || window.confirm("Ungespeicherte Eingaben verwerfen?")) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = pathElementInputSchema.safeParse({
      elementType: "path",
      name: form.name,
      surface: form.surface,
      ...layoutFormValueToLayout(form),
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
    const rowsError = getGardenLayoutRowsError(parsed.data, gridRows, gridColumns);
    if (rowsError) {
      setError(rowsError);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const saved = await apiRequest("/api/paths", path ? "PUT" : "POST", path ? { ...parsed.data, id: path.id } : parsed.data) as { id: string };
      await onSaved(path ? { action: "update" } : {
        action: "create",
        snapshot: { elementType: "path", element: { ...parsed.data, id: saved.id } },
      });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!path || !window.confirm(`Weg "${path.name}" löschen?`)) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await apiRequest("/api/paths", "DELETE", { id: path.id });
      await onSaved({ action: "delete" });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <FormDrawer open title={path ? "Weg bearbeiten" : "Neuer Weg"} description="Verlauf, Belag, Position und Breite für deinen Gartenplan." dirty={dirty} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={saving || deleting} className="space-y-5">
          <Field label="Name">
            <Input data-autofocus value={form.name} onChange={(event) => updateForm("name", event.target.value)} placeholder="z. B. Hauptweg" required maxLength={100} aria-invalid={Boolean(fieldErrors.name)} />
          </Field>
          {fieldErrors.name && <p role="alert" className="-mt-3 text-sm text-terracotta">{fieldErrors.name}</p>}
          <Field label="Belag">
            <Select value={form.surface} onChange={(event) => updateForm("surface", event.target.value)}>
              <option value="erde">Erde</option>
              <option value="kies">Kies</option>
              <option value="rasen">Rasen</option>
              <option value="pflaster">Pflaster</option>
            </Select>
          </Field>
          <LayoutFields value={form} onChange={updateForm} errors={fieldErrors} minimumWidth={PATH_MIN_WIDTH} maximumHeight={PATH_MAX_HEIGHT} gridRows={gridRows} gridColumns={gridColumns} gridCellSizeCm={gridCellSizeCm} />
        </fieldset>
        {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}
        <div className="flex flex-wrap gap-3 border-t border-line pt-5">
          <Button type="submit" disabled={saving || deleting}>{saving ? "Speichere …" : path ? "Änderungen speichern" : "Weg anlegen"}</Button>
          <Button variant="secondary" onClick={requestClose} disabled={saving || deleting}>Abbrechen</Button>
        </div>
        {path && (
          <div className="border-t border-line pt-5">
            <Button variant="secondary" className="text-terracotta" onClick={() => void remove()} disabled={saving || deleting}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleting ? "Lösche …" : "Weg löschen"}
            </Button>
          </div>
        )}
      </form>
    </FormDrawer>
  );
}
