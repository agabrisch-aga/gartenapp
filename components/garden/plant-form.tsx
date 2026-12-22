"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import { apiRequest } from "@/lib/client-api";
import { today } from "@/lib/dates";
import { compareBeds } from "@/lib/garden-view";
import { plantInputSchema } from "@/lib/validations";
import type { Bed, PlantWithBed } from "@/types";

type PlantFormValue = {
  name: string;
  emoji: string;
  bedId: string;
  planted: string;
  harvestStart: string;
  harvestEnd: string;
  waterNeeds: string;
  status: string;
  sunNeed: string;
  spacing: string;
  companion: string;
};

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1 text-sm text-terracotta">{message}</p> : null;
}

export function PlantForm({
  beds,
  plant,
  initialBedId,
  onClose,
  onSaved,
}: {
  beds: Bed[];
  plant?: PlantWithBed | null;
  initialBedId?: string | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initial: PlantFormValue = {
    name: plant?.name ?? "",
    emoji: plant?.emoji ?? "🌱",
    bedId: plant?.bedId ?? initialBedId ?? "",
    planted: plant?.planted ?? today(),
    harvestStart: plant?.harvestStart ?? "",
    harvestEnd: plant?.harvestEnd ?? "",
    waterNeeds: plant?.waterNeeds ?? "mittel",
    status: plant?.status ?? "gepflanzt",
    sunNeed: plant?.sunNeed ?? "",
    spacing: plant?.spacing ?? "",
    companion: plant?.companion ?? "",
  };
  const [form, setForm] = useState<PlantFormValue>(initial);
  const [detailsOpen, setDetailsOpen] = useState(Boolean(plant));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const sortedBeds = [...beds].sort(compareBeds);

  function updateForm(field: keyof PlantFormValue, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function requestClose() {
    if (!dirty || window.confirm("Ungespeicherte Eingaben verwerfen?")) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = plantInputSchema.safeParse({
      ...form,
      harvestStart: form.harvestStart || null,
      harvestEnd: form.harvestEnd || null,
      sunNeed: form.sunNeed || null,
      spacing: form.spacing || null,
      companion: form.companion || null,
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      setError(parsed.error.issues.find((issue) => !["name", "bedId", "planted"].includes(String(issue.path[0])))?.message ?? null);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await apiRequest("/api/plants", plant ? "PUT" : "POST", plant ? { ...parsed.data, id: plant.id } : parsed.data);
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!plant || !window.confirm(`Pflanze "${plant.name}" löschen?`)) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await apiRequest("/api/plants", "DELETE", { id: plant.id });
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <FormDrawer open title={plant ? "Pflanze bearbeiten" : "Pflanze hinzufügen"} description="Die wichtigsten Angaben zuerst, Details bei Bedarf." dirty={dirty} onClose={onClose}>
      {sortedBeds.length === 0 ? (
        <div>
          <p className="text-sm text-muted">Lege zuerst ein Beet an, bevor du eine Pflanze hinzufügst.</p>
          <Button className="mt-5" variant="secondary" onClick={onClose}>Schließen</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <fieldset disabled={saving || deleting} className="space-y-5">
            <div>
              <Field label="Name">
                <Input data-autofocus value={form.name} onChange={(event) => updateForm("name", event.target.value)} placeholder="z. B. Tomate Primabella" required maxLength={100} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "plant-name-error" : undefined} />
              </Field>
              <FieldError id="plant-name-error" message={fieldErrors.name} />
            </div>
            <div>
              <Field label="Beet">
                <Select value={form.bedId} onChange={(event) => updateForm("bedId", event.target.value)} required aria-invalid={Boolean(fieldErrors.bedId)} aria-describedby={fieldErrors.bedId ? "plant-bed-error" : undefined}>
                  <option value="">Beet auswählen</option>
                  {sortedBeds.map((bed) => <option key={bed.id} value={bed.id}>{bed.name}</option>)}
                </Select>
              </Field>
              <FieldError id="plant-bed-error" message={fieldErrors.bedId} />
            </div>
            <div>
              <Field label="Pflanzdatum">
                <Input type="date" value={form.planted} onChange={(event) => updateForm("planted", event.target.value)} required aria-invalid={Boolean(fieldErrors.planted)} aria-describedby={fieldErrors.planted ? "plant-date-error" : undefined} />
              </Field>
              <FieldError id="plant-date-error" message={fieldErrors.planted} />
            </div>

            <details className="rounded-[10px] border border-line bg-white p-4" open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}>
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-forest">Optionale Details</summary>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Emoji">
                  <Input value={form.emoji} onChange={(event) => updateForm("emoji", event.target.value)} maxLength={8} required />
                </Field>
                <Field label="Status">
                  <Select value={form.status} onChange={(event) => updateForm("status", event.target.value)}>
                    <option value="gepflanzt">gepflanzt</option>
                    <option value="wachsend">wachsend</option>
                    <option value="erntereif">erntereif</option>
                  </Select>
                </Field>
                <Field label="Erntebeginn">
                  <Input type="date" value={form.harvestStart} onChange={(event) => updateForm("harvestStart", event.target.value)} />
                </Field>
                <Field label="Ernteende">
                  <Input type="date" value={form.harvestEnd} onChange={(event) => updateForm("harvestEnd", event.target.value)} />
                </Field>
                <Field label="Wasserbedarf">
                  <Select value={form.waterNeeds} onChange={(event) => updateForm("waterNeeds", event.target.value)}>
                    <option value="niedrig">niedrig</option>
                    <option value="mittel">mittel</option>
                    <option value="hoch">hoch</option>
                  </Select>
                </Field>
                <Field label="Sonnenbedarf">
                  <Input value={form.sunNeed} onChange={(event) => updateForm("sunNeed", event.target.value)} placeholder="z. B. sonnig" maxLength={100} />
                </Field>
                <Field label="Pflanzabstand">
                  <Input value={form.spacing} onChange={(event) => updateForm("spacing", event.target.value)} placeholder="z. B. 40 cm" maxLength={100} />
                </Field>
                <Field label="Begleitpflanze">
                  <Input value={form.companion} onChange={(event) => updateForm("companion", event.target.value)} placeholder="z. B. Basilikum" maxLength={100} />
                </Field>
              </div>
            </details>
          </fieldset>
          {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}
          <div className="flex flex-wrap gap-3 border-t border-line pt-5">
            <Button type="submit" disabled={saving || deleting}>{saving ? "Speichere …" : plant ? "Änderungen speichern" : "Pflanze anlegen"}</Button>
            <Button variant="secondary" onClick={requestClose} disabled={saving || deleting}>Abbrechen</Button>
          </div>
          {plant && (
            <div className="border-t border-line pt-5">
              <Button variant="secondary" className="text-terracotta" onClick={() => void remove()} disabled={saving || deleting}>
                <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleting ? "Lösche …" : "Pflanze löschen"}
              </Button>
            </div>
          )}
        </form>
      )}
    </FormDrawer>
  );
}
