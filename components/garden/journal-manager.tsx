"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { JournalPlantPicker } from "@/components/garden/journal-plant-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { formatDate, today } from "@/lib/dates";
import { suggestPlantEmoji } from "@/lib/plant-emoji";
import { useResource } from "@/lib/use-resource";
import { journalInputSchema } from "@/lib/validations";
import type { JournalEntryWithPlant, Plant, Seed } from "@/types";

type JournalForm = {
  plantId: string;
  seedId: string;
  date: string;
  title: string;
  content: string;
  mood: string;
};

function createEmptyForm(): JournalForm {
  return { plantId: "", seedId: "", date: today(), title: "", content: "", mood: "" };
}

export function JournalManager() {
  const {
    data: entries,
    error: entriesError,
    loading: entriesLoading,
    reload: reloadEntries,
  } = useResource<JournalEntryWithPlant[]>("/api/journal");
  const {
    data: plants,
    error: plantsError,
    loading: plantsLoading,
  } = useResource<Plant[]>("/api/plants");
  const {
    data: seeds,
    error: seedsError,
    loading: seedsLoading,
  } = useResource<Seed[]>("/api/seeds");
  const [form, setForm] = useState<JournalForm>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loading = entriesLoading || plantsLoading || seedsLoading;
  const error = entriesError ?? plantsError ?? seedsError;

  function updateForm(field: keyof JournalForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = journalInputSchema.safeParse({
      ...form,
      plantId: form.plantId || null,
      seedId: form.seedId || null,
      mood: form.mood || null,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await apiRequest(
        "/api/journal",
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

  function startEdit(entry: JournalEntryWithPlant) {
    setEditingId(entry.id);
    setForm({
      plantId: entry.plantId ?? "",
      seedId: entry.seedId ?? "",
      date: entry.date,
      title: entry.title,
      content: entry.content,
      mood: entry.mood ?? "",
    });
    setFormError(null);
  }

  async function remove(entry: JournalEntryWithPlant) {
    if (!window.confirm(`Tagebucheintrag "${entry.title}" löschen?`)) {
      return;
    }

    setFormError(null);

    try {
      await apiRequest("/api/journal", "DELETE", { id: entry.id });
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
        <h3 className="text-lg font-semibold text-forest">Pflanz-Tagebuch</h3>
        <p className="text-sm text-muted">
          Halte Pflanzaktionen, Beobachtungen und Notizen fest.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <JournalPlantPicker
              plants={plants ?? []}
              seeds={seeds ?? []}
              value={{ plantId: form.plantId, seedId: form.seedId }}
              onChange={({ plantId, seedId }) => setForm((current) => ({ ...current, plantId, seedId }))}
              disabled={saving || loading}
            />
          </div>
          <Field label="Datum" className="sm:col-span-2">
            <Input
              type="date"
              value={form.date}
              onChange={(event) => updateForm("date", event.target.value)}
            />
          </Field>
          <Field label="Titel" className="sm:col-span-2">
            <Input
              value={form.title}
              onChange={(event) => updateForm("title", event.target.value)}
              placeholder="z. B. Tomaten eingepflanzt"
            />
          </Field>
          <Field label="Notiz" className="sm:col-span-2">
            <Textarea
              value={form.content}
              onChange={(event) => updateForm("content", event.target.value)}
              rows={4}
              placeholder="Was ist passiert?"
            />
          </Field>
          <Field label="Stimmung (optional)">
            <Input
              value={form.mood}
              onChange={(event) => updateForm("mood", event.target.value)}
              placeholder="z. B. zufrieden"
            />
          </Field>
        </div>
        <div className="mt-4 flex gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
          <Button type="submit" disabled={saving}>
            {saving ? "Speichern …" : editingId ? "Aktualisieren" : "Eintrag hinzufügen"}
          </Button>
          {editingId && (
            <Button variant="secondary" onClick={cancelEdit}>
              Abbrechen
            </Button>
          )}
        </div>
        {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
      </form>

      {loading && <p className="text-sm text-muted">Tagebuch wird geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && entries?.length === 0 && (
        <p className="text-sm text-muted">Noch keine Tagebucheinträge.</p>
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
                <h4 className="font-semibold text-forest">{entry.title}</h4>
                {entry.plant && (
                  <p className="mt-1 text-sm text-forest-soft">
                    {entry.plant.emoji} {entry.plant.name}
                  </p>
                )}
                {entry.seed && (
                  <p className="mt-1 text-sm text-forest-soft">
                    {suggestPlantEmoji(entry.seed.name)} {entry.seed.name}
                    <span className="text-muted"> · Saatgut{entry.seed.variety ? ` · ${entry.seed.variety}` : ""}</span>
                  </p>
                )}
              </div>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  className="px-2 py-1"
                  onClick={() => startEdit(entry)}
                  aria-label={`${entry.title} bearbeiten`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="danger"
                  className="px-2 py-1"
                  onClick={() => void remove(entry)}
                  aria-label={`${entry.title} löschen`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-ink">{entry.content}</p>
            {entry.mood && <p className="mt-2 text-xs text-muted">Stimmung: {entry.mood}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
