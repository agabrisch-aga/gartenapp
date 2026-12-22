"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { formatDate, today } from "@/lib/dates";
import { useResource } from "@/lib/use-resource";
import { harvestInputSchema } from "@/lib/validations";
import type { HarvestEntryWithPlant, Plant } from "@/types";

type HarvestForm = {
  plantId: string;
  date: string;
  quantity: string;
  notes: string;
};

function createEmptyForm(): HarvestForm {
  return { plantId: "", date: today(), quantity: "", notes: "" };
}

export function HarvestManager() {
  const {
    data: entries,
    error: entriesError,
    loading: entriesLoading,
    reload: reloadEntries,
  } = useResource<HarvestEntryWithPlant[]>("/api/harvest");
  const {
    data: plants,
    error: plantsError,
    loading: plantsLoading,
  } = useResource<Plant[]>("/api/plants");
  const [form, setForm] = useState<HarvestForm>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loading = entriesLoading || plantsLoading;
  const error = entriesError ?? plantsError;

  function updateForm(field: keyof HarvestForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = harvestInputSchema.safeParse({
      ...form,
      quantity: Number(form.quantity),
      notes: form.notes || null,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await apiRequest(
        "/api/harvest",
        editingId ? "PUT" : "POST",
        editingId ? { ...parsed.data, id: editingId } : parsed.data,
      );
      cancelEdit();
      await reloadEntries();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(entry: HarvestEntryWithPlant) {
    setEditingId(entry.id);
    setForm({
      plantId: entry.plantId,
      date: entry.date,
      quantity: String(entry.quantity),
      notes: entry.notes ?? "",
    });
    setFormError(null);
  }

  async function remove(entry: HarvestEntryWithPlant) {
    if (!window.confirm(`Ernte-Eintrag vom ${formatDate(entry.date)} löschen?`)) {
      return;
    }

    setFormError(null);

    try {
      await apiRequest("/api/harvest", "DELETE", { id: entry.id });
      if (editingId === entry.id) {
        cancelEdit();
      }
      await reloadEntries();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Löschen fehlgeschlagen.");
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-forest">Ernte-Einträge</h3>
        <p className="text-sm text-muted">
          Halte fest, was du wann und in welcher Menge geerntet hast.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Pflanze">
            <Select
              value={form.plantId}
              onChange={(event) => updateForm("plantId", event.target.value)}
            >
              <option value="">Pflanze auswählen</option>
              {plants?.map((plant) => (
                <option key={plant.id} value={plant.id}>
                  {plant.emoji} {plant.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Datum">
            <Input
              type="date"
              value={form.date}
              onChange={(event) => updateForm("date", event.target.value)}
            />
          </Field>
          <Field label="Menge in kg">
            <Input
              type="number"
              min="0"
              step="0.1"
              value={form.quantity}
              onChange={(event) => updateForm("quantity", event.target.value)}
              placeholder="z. B. 1.5"
            />
          </Field>
          <Field label="Notiz (optional)">
            <Input
              value={form.notes}
              onChange={(event) => updateForm("notes", event.target.value)}
              placeholder="z. B. vom Beet geerntet"
            />
          </Field>
        </div>
        <div className="mt-4 flex gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
          <Button type="submit" disabled={saving || !plants || plants.length === 0}>
            {saving ? "Speichern …" : editingId ? "Aktualisieren" : "Ernte eintragen"}
          </Button>
          {editingId && (
            <Button variant="secondary" onClick={cancelEdit}>
              Abbrechen
            </Button>
          )}
        </div>
        {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
        {!loading && plants?.length === 0 && (
          <p className="mt-3 text-sm text-terracotta">
            Lege zuerst eine Pflanze an, bevor du Ernte einträgst.
          </p>
        )}
      </form>

      {loading && <p className="text-sm text-muted">Ernte-Einträge werden geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && entries?.length === 0 && (
        <p className="text-sm text-muted">Noch keine Ernte-Einträge.</p>
      )}

      <div className="space-y-3">
        {entries?.map((entry) => (
          <article
            key={entry.id}
            className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted">{formatDate(entry.date)}</p>
                <h4 className="font-semibold text-forest">
                  {entry.plant.emoji} {entry.plant.name}
                </h4>
                <p className="mt-1 text-sm font-medium text-terracotta">
                  {entry.quantity.toFixed(1)} kg
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  className="px-2 py-1"
                  onClick={() => startEdit(entry)}
                  aria-label="Ernte-Eintrag bearbeiten"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="danger"
                  className="px-2 py-1"
                  onClick={() => void remove(entry)}
                  aria-label="Ernte-Eintrag löschen"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {entry.notes && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{entry.notes}</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
