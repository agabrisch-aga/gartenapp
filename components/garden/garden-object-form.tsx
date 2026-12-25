"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { LayoutFields } from "@/components/garden/layout-fields";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import { BED_GRID_COLUMNS, BED_GRID_MAX_ROWS, findAvailableBedLayout, getBedRotation, getLayoutFootprint, type BedLayout } from "@/lib/bed-layout";
import { apiRequest } from "@/lib/client-api";
import { isLayoutInside } from "@/lib/garden-containers";
import {
  GARDEN_OBJECT_DEFAULT_COLORS,
  GARDEN_OBJECT_LABELS,
  GARDEN_OBJECT_TYPES,
  getGardenElementDefaultLayout,
  getGardenObjectDefaultColor,
  getGardenObjectLabel,
  isGardenObjectType,
  requiresGardenObjectVolume,
  type GardenObjectType,
} from "@/lib/garden-objects";
import {
  getGardenPlanEntries,
  layoutFormValueToLayout,
  layoutToFormValue,
  type LayoutFormValue,
} from "@/lib/garden-plan-layout";
import type { GardenFormSaveResult } from "@/lib/garden-plan-history";
import { gardenObjectInputSchema, getGardenLayoutRowsError } from "@/lib/validations";
import type { BedWithPlants, GardenPath } from "@/types";

type GardenObjectFormValue = LayoutFormValue & {
  objectType: string;
  name: string;
  color: string;
  volumeLiters: string;
  container: string;
  rotation: string;
};

export function GardenObjectForm({
  object,
  initialObjectType = "greenhouse",
  beds,
  paths,
  gridCellSizeCm,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  initialLayout,
  onClose,
  onSaved,
}: {
  object?: GardenPath | null;
  initialObjectType?: GardenObjectType;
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
  const currentEntry = object
    ? layoutEntries.find((entry) => entry.bed.elementType === "object" && entry.bed.source.id === object.id)
    : undefined;
  const initialType = object && isGardenObjectType(object.objectType) ? object.objectType : initialObjectType;
  const defaults = getGardenElementDefaultLayout(initialType);
  const formInitialLayout = currentEntry?.layout ?? initialLayout ?? findAvailableBedLayout(
    layoutEntries.filter((entry) => !object || entry.bed.source.id !== object.id).map((entry) => entry.layout),
    defaults.width,
    defaults.height,
    gridRows,
    gridColumns,
  );
  const initial: GardenObjectFormValue = {
    objectType: initialType,
    name: object?.name ?? "",
    color: object?.color ?? getGardenObjectDefaultColor(initialType),
    volumeLiters: object?.volumeLiters?.toString() ?? "",
    container: object?.containerBedId
      ? `bed:${object.containerBedId}`
      : object?.containerObjectId
        ? `object:${object.containerObjectId}`
        : "",
    rotation: String(getBedRotation(formInitialLayout)),
    ...layoutToFormValue(formInitialLayout),
  };
  const [form, setForm] = useState<GardenObjectFormValue>(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const objectType = isGardenObjectType(form.objectType) ? form.objectType : "greenhouse";
  const label = getGardenObjectLabel(objectType);
  const greenhouses = paths.filter((path) => path.objectType === "greenhouse" && path.id !== object?.id);

  function updateForm(field: keyof GardenObjectFormValue, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateObjectType(value: string) {
    setForm((current) => ({
      ...current,
      objectType: value,
      color: GARDEN_OBJECT_DEFAULT_COLORS[isGardenObjectType(value) ? value : "greenhouse"],
      volumeLiters: requiresGardenObjectVolume(value) ? current.volumeLiters : "",
      container: value === "plant_sack" ? current.container : "",
    }));
  }

  function updateContainer(value: string) {
    setForm((current) => {
      if (!value) {
        return { ...current, container: "" };
      }
      const [elementType, id] = value.split(":");
      const container = layoutEntries.find((entry) => entry.bed.elementType === elementType && entry.bed.source.id === id);
      if (!container) {
        return { ...current, container: value };
      }
      const footprint = getLayoutFootprint(container.layout);
      return {
        ...current,
        container: value,
        layoutX: String(footprint.layoutX),
        layoutY: String(footprint.layoutY),
        layoutWidth: "1",
        layoutHeight: "1",
        rotation: "0",
      };
    });
  }

  function requestClose() {
    if (!dirty || window.confirm("Ungespeicherte Eingaben verwerfen?")) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = { ...layoutFormValueToLayout(form), rotation: Number(form.rotation) };
    const parsed = gardenObjectInputSchema.safeParse({
      elementType: "object",
      objectType: form.objectType,
      name: form.name,
      color: form.color,
      volumeLiters: requiresGardenObjectVolume(form.objectType)
        ? form.volumeLiters === ""
          ? null
          : Number(form.volumeLiters)
        : null,
      containerBedId: form.container.startsWith("bed:") ? form.container.slice(4) : null,
      containerObjectId: form.container.startsWith("object:") ? form.container.slice(7) : null,
      ...candidate,
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      setError(parsed.error.issues.find((issue) => String(issue.path[0]).startsWith("layout") || issue.path[0] === "rotation")?.message ?? null);
      return;
    }
    const rowsError = getGardenLayoutRowsError(parsed.data, gridRows, gridColumns);
    if (rowsError) {
      setError(rowsError);
      return;
    }
    if (parsed.data.containerBedId || parsed.data.containerObjectId) {
      const containerId = parsed.data.containerBedId ?? parsed.data.containerObjectId;
      const containerType = parsed.data.containerBedId ? "bed" : "object";
      const container = layoutEntries.find((entry) => entry.bed.elementType === containerType && entry.bed.source.id === containerId);
      if (!container || !isLayoutInside(candidate, container.layout)) {
        setError("Der Pflanzsack muss vollständig innerhalb des Beets oder Gewächshauses liegen.");
        return;
      }
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const saved = await apiRequest("/api/paths", object ? "PUT" : "POST", object ? { ...parsed.data, id: object.id } : parsed.data) as { id: string };
      await onSaved(object ? { action: "update" } : {
        action: "create",
        snapshot: { elementType: "object", element: { ...parsed.data, id: saved.id } },
      });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!object || !window.confirm(`${label} "${object.name}" löschen?`)) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await apiRequest("/api/paths", "DELETE", { id: object.id });
      await onSaved({ action: "delete" });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <FormDrawer open title={object ? `${label} bearbeiten` : `${label} anlegen`} description="Typ, Volumen, Behälter, Position und Größe für deinen Gartenplan." dirty={dirty} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={saving || deleting} className="space-y-5">
          <Field label="Objekttyp">
            <Select value={form.objectType} onChange={(event) => updateObjectType(event.target.value)}>
              {GARDEN_OBJECT_TYPES.map((type) => (
                <option key={type} value={type}>{GARDEN_OBJECT_LABELS[type]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Name">
            <Input
              data-autofocus
              value={form.name}
              onChange={(event) => updateForm("name", event.target.value)}
              placeholder={`z. B. ${label}`}
              required
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.name)}
            />
          </Field>
          {fieldErrors.name && <p role="alert" className="-mt-3 text-sm text-terracotta">{fieldErrors.name}</p>}
          <Field label="Farbetikett">
            <Input type="color" value={form.color} onChange={(event) => updateForm("color", event.target.value)} className="h-12 p-1" />
          </Field>
          {requiresGardenObjectVolume(objectType) && (
            <Field label="Volumen (Liter)">
              <Input
                type="number"
                min={1}
                max={1000000}
                step={1}
                required
                value={form.volumeLiters}
                onChange={(event) => updateForm("volumeLiters", event.target.value)}
                placeholder="z. B. 50"
                aria-invalid={Boolean(fieldErrors.volumeLiters)}
              />
            </Field>
          )}
          {fieldErrors.volumeLiters && <p role="alert" className="text-sm text-terracotta">{fieldErrors.volumeLiters}</p>}
          {objectType === "plant_sack" && (
            <div>
              <Field label="Behälter (optional)">
                <Select value={form.container} onChange={(event) => updateContainer(event.target.value)}>
                  <option value="">Freistehend</option>
                  {beds.map((bed) => <option key={bed.id} value={`bed:${bed.id}`}>Beet: {bed.name}</option>)}
                  {greenhouses.map((greenhouse) => <option key={greenhouse.id} value={`object:${greenhouse.id}`}>Gewächshaus: {greenhouse.name}</option>)}
                </Select>
              </Field>
              <p className="mt-1 text-xs leading-5 text-muted">Ein zugeordneter Pflanzsack liegt vollständig im Behälter und wandert beim Verschieben automatisch mit.</p>
            </div>
          )}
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
          <Button type="submit" disabled={saving || deleting}>{saving ? "Speichere …" : object ? "Änderungen speichern" : `${label} anlegen`}</Button>
          <Button variant="secondary" onClick={requestClose} disabled={saving || deleting}>Abbrechen</Button>
        </div>
        {object && (
          <div className="border-t border-line pt-5">
            <Button variant="secondary" className="text-terracotta" onClick={() => void remove()} disabled={saving || deleting}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleting ? "Lösche …" : `${label} löschen`}
            </Button>
          </div>
        )}
      </form>
    </FormDrawer>
  );
}
