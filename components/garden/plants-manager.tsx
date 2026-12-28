"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { formatDate, today } from "@/lib/dates";
import { getPlantLocationLabel, PLANT_LOCATION_LABELS, PLANT_LOCATION_TYPES } from "@/lib/plant-locations";
import { useResource } from "@/lib/use-resource";
import { plantInputSchema } from "@/lib/validations";
import type { Bed, PlantWithBed } from "@/types";

type PlantForm = {
  name: string;
  emoji: string;
  bedId: string;
  locationType: string;
  planted: string;
  bedUntil: string;
  harvestStart: string;
  harvestEnd: string;
  waterNeeds: string;
  status: string;
  sunNeed: string;
  spacing: string;
  companion: string;
};

function createEmptyForm(): PlantForm {
  return {
    name: "",
    emoji: "🌱",
    bedId: "",
    locationType: "beet",
    planted: today(),
    bedUntil: "",
    harvestStart: "",
    harvestEnd: "",
    waterNeeds: "mittel",
    status: "gepflanzt",
    sunNeed: "",
    spacing: "",
    companion: "",
  };
}

export function PlantsManager() {
  const {
    data: plants,
    error: plantsError,
    loading: plantsLoading,
    reload: reloadPlants,
  } = useResource<PlantWithBed[]>("/api/plants");
  const {
    data: beds,
    error: bedsError,
    loading: bedsLoading,
  } = useResource<Bed[]>("/api/beds");
  const [form, setForm] = useState<PlantForm>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loading = plantsLoading || bedsLoading;
  const error = plantsError ?? bedsError;

  function updateForm(field: keyof PlantForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError(null);
  }

  function updateLocationType(locationType: string) {
    setForm((current) => ({ ...current, locationType, bedId: locationType === "beet" ? current.bedId : "" }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = plantInputSchema.safeParse({
      ...form,
      bedId: form.locationType === "beet" ? form.bedId : null,
      bedUntil: form.locationType === "beet" ? form.bedUntil || null : null,
      harvestStart: form.harvestStart || null,
      harvestEnd: form.harvestEnd || null,
      sunNeed: form.sunNeed || null,
      spacing: form.spacing || null,
      companion: form.companion || null,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await apiRequest(
        "/api/plants",
        editingId ? "PUT" : "POST",
        editingId ? { ...parsed.data, id: editingId } : parsed.data,
      );
      cancelEdit();
      await reloadPlants();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(plant: PlantWithBed) {
    setEditingId(plant.id);
    setForm({
      name: plant.name,
      emoji: plant.emoji,
      bedId: plant.bedId ?? "",
      locationType: plant.locationType,
      planted: plant.planted,
      bedUntil: plant.bedUntil ?? "",
      harvestStart: plant.harvestStart ?? "",
      harvestEnd: plant.harvestEnd ?? "",
      waterNeeds: plant.waterNeeds,
      status: plant.status,
      sunNeed: plant.sunNeed ?? "",
      spacing: plant.spacing ?? "",
      companion: plant.companion ?? "",
    });
    setFormError(null);
  }

  async function remove(plant: PlantWithBed) {
    if (!window.confirm(`Pflanze "${plant.name}" löschen?`)) {
      return;
    }

    setFormError(null);

    try {
      await apiRequest("/api/plants", "DELETE", { id: plant.id });
      if (editingId === plant.id) {
        cancelEdit();
      }
      await reloadPlants();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Löschen fehlgeschlagen.");
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-forest">Pflanzen</h3>
        <p className="text-sm text-muted">
          Ordne Pflanzen einem Standort zu und halte Ernte- und Pflegeangaben fest.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Name">
            <Input
              value={form.name}
              onChange={(event) => updateForm("name", event.target.value)}
              placeholder="z. B. Tomate"
            />
          </Field>
          <Field label="Emoji">
            <Input
              value={form.emoji}
              onChange={(event) => updateForm("emoji", event.target.value)}
              maxLength={8}
            />
          </Field>
          <Field label="Standort">
            <Select value={form.locationType} onChange={(event) => updateLocationType(event.target.value)}>
              {PLANT_LOCATION_TYPES.map((locationType) => (
                <option key={locationType} value={locationType}>{PLANT_LOCATION_LABELS[locationType]}</option>
              ))}
            </Select>
          </Field>
          {form.locationType === "beet" && (
            <Field label="Beet">
              <Select value={form.bedId} onChange={(event) => updateForm("bedId", event.target.value)}>
                <option value="">Beet auswählen</option>
                {beds?.map((bed) => (
                  <option key={bed.id} value={bed.id}>{bed.name}</option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Pflanzdatum">
            <Input
              type="date"
              value={form.planted}
              onChange={(event) => updateForm("planted", event.target.value)}
            />
          </Field>
          {form.locationType === "beet" && (
            <Field label="Beet belegt bis (optional)">
              <Input
                type="date"
                value={form.bedUntil}
                min={form.planted}
                onChange={(event) => updateForm("bedUntil", event.target.value)}
              />
            </Field>
          )}
          <Field label="Erntebeginn (optional)">
            <Input
              type="date"
              value={form.harvestStart}
              onChange={(event) => updateForm("harvestStart", event.target.value)}
            />
          </Field>
          <Field label="Ernteende (optional)">
            <Input
              type="date"
              value={form.harvestEnd}
              onChange={(event) => updateForm("harvestEnd", event.target.value)}
            />
          </Field>
          <Field label="Wasserbedarf">
            <Select
              value={form.waterNeeds}
              onChange={(event) => updateForm("waterNeeds", event.target.value)}
            >
              <option value="niedrig">niedrig</option>
              <option value="mittel">mittel</option>
              <option value="hoch">hoch</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(event) => updateForm("status", event.target.value)}
            >
              <option value="geplant">geplant</option>
              <option value="gepflanzt">gepflanzt</option>
              <option value="wachsend">wachsend</option>
              <option value="erntereif">erntereif</option>
            </Select>
          </Field>
          <Field label="Sonnenbedarf (optional)">
            <Input
              value={form.sunNeed}
              onChange={(event) => updateForm("sunNeed", event.target.value)}
              placeholder="z. B. sonnig"
            />
          </Field>
          <Field label="Pflanzabstand (optional)">
            <Input
              value={form.spacing}
              onChange={(event) => updateForm("spacing", event.target.value)}
              placeholder="z. B. 40 cm"
            />
          </Field>
          <Field label="Begleitpflanze (optional)">
            <Input
              value={form.companion}
              onChange={(event) => updateForm("companion", event.target.value)}
              placeholder="z. B. Basilikum"
            />
          </Field>
        </div>
        <div className="mt-4 flex gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
          <Button type="submit" disabled={saving}>
            {saving ? "Speichern …" : editingId ? "Aktualisieren" : "Pflanze hinzufügen"}
          </Button>
          {editingId && (
            <Button variant="secondary" onClick={cancelEdit}>
              Abbrechen
            </Button>
          )}
        </div>
        {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
        {!loading && beds?.length === 0 && form.locationType === "beet" && (
          <p className="mt-3 text-sm text-muted">
            Lege für den Standort Beet zuerst ein Beet an oder wähle Frühbeet, Topf oder Anzucht.
          </p>
        )}
      </form>

      {loading && <p className="text-sm text-muted">Pflanzen werden geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && plants?.length === 0 && (
        <p className="text-sm text-muted">Noch keine Pflanzen angelegt.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {plants?.map((plant) => (
          <article
            key={plant.id}
            className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl" aria-hidden="true">
                  {plant.emoji}
                </span>
                <div>
                  <h4 className="font-semibold text-forest">{plant.name}</h4>
                  <p className="text-sm text-muted">
                    {getPlantLocationLabel(plant)} · gepflanzt am {formatDate(plant.planted)}
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  className="px-2 py-1"
                  onClick={() => startEdit(plant)}
                  aria-label={`${plant.name} bearbeiten`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="danger"
                  className="px-2 py-1"
                  onClick={() => void remove(plant)}
                  aria-label={`${plant.name} löschen`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
              <span className="rounded-full bg-sage-light px-2 py-1">{plant.status}</span>
              <span className="rounded-full bg-paper-deep px-2 py-1">
                Wasser: {plant.waterNeeds}
              </span>
              {plant.harvestStart && (
                <span className="rounded-full bg-terracotta-light px-2 py-1">
                  Ernte: {formatDate(plant.harvestStart)}
                  {plant.harvestEnd ? ` – ${formatDate(plant.harvestEnd)}` : ""}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
