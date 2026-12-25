"use client";

import { Pencil, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { JournalPlantPicker } from "@/components/garden/journal-plant-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import {
  formatJournalTagsInput,
  getJournalEntrySubjectName,
  getJournalEntryTitle,
  getJournalEntryTypeLabel,
  getVisibleJournalEntries,
  JOURNAL_ENTRY_TYPE_LABELS,
  JOURNAL_ENTRY_TYPES,
  parseJournalTagsInput,
  type JournalEntryView,
} from "@/lib/journal-entries";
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
  entryType: string;
  tags: string;
};

const views: Array<{ value: JournalEntryView; label: string }> = [
  { value: "alle", label: "Alle" },
  { value: "chronik", label: "Chronik" },
  { value: "erfahrungen", label: "Erfahrungen & Wissen" },
];

function createEmptyForm(): JournalForm {
  return {
    plantId: "",
    seedId: "",
    date: "",
    title: "",
    content: "",
    mood: "",
    entryType: "notiz",
    tags: "",
  };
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
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("alle");
  const [view, setView] = useState<JournalEntryView>("alle");

  const loading = entriesLoading || plantsLoading || seedsLoading;
  const error = entriesError ?? plantsError ?? seedsError;
  const visibleEntries = useMemo(
    () => getVisibleJournalEntries(entries ?? [], { query, type: typeFilter, view }),
    [entries, query, typeFilter, view],
  );
  const hasFilters = Boolean(query.trim()) || typeFilter !== "alle" || view !== "alle";

  function updateForm(field: keyof JournalForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function resetFilters() {
    setQuery("");
    setTypeFilter("alle");
    setView("alle");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError(null);
  }

  function entryTitle(entry: JournalEntryWithPlant) {
    return getJournalEntryTitle(entry, getJournalEntrySubjectName(entry));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = journalInputSchema.safeParse({
      ...form,
      plantId: form.plantId || null,
      seedId: form.seedId || null,
      date: form.date || null,
      title: form.title || null,
      mood: form.mood || null,
      tags: parseJournalTagsInput(form.tags),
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
      resetFilters();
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
      date: entry.date ?? "",
      title: entry.title ?? "",
      content: entry.content,
      mood: entry.mood ?? "",
      entryType: entry.entryType,
      tags: formatJournalTagsInput(entry.tags),
    });
    setFormError(null);
  }

  async function remove(entry: JournalEntryWithPlant) {
    if (!window.confirm(`Tagebucheintrag "${entryTitle(entry)}" löschen?`)) {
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
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-forest">Pflanz-Tagebuch & Erfahrungen</h3>
        <p className="text-sm text-muted">
          Halte Ereignisse fest oder sammle zeitloses Wissen zu deinen Pflanzen.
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
          <Field label="Notiz" className="sm:col-span-2">
            <Textarea
              value={form.content}
              onChange={(event) => updateForm("content", event.target.value)}
              rows={5}
              required
              maxLength={10000}
              placeholder="z. B. Habanero keimt langsam, braucht viel Wärme und wächst im Topf gut …"
            />
          </Field>
          <Field label="Art">
            <Select value={form.entryType} onChange={(event) => updateForm("entryType", event.target.value)}>
              {JOURNAL_ENTRY_TYPES.map((entryType) => (
                <option key={entryType} value={entryType}>{JOURNAL_ENTRY_TYPE_LABELS[entryType]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Datum (optional)">
            <Input
              type="date"
              value={form.date}
              onChange={(event) => updateForm("date", event.target.value)}
            />
          </Field>
          <Field label="Titel (optional)" className="sm:col-span-2">
            <Input
              value={form.title}
              onChange={(event) => updateForm("title", event.target.value)}
              maxLength={100}
              placeholder="Ohne Titel entsteht automatisch eine passende Überschrift"
            />
          </Field>
          <Field label="Tags (optional)">
            <Input
              value={form.tags}
              onChange={(event) => updateForm("tags", event.target.value)}
              placeholder="Keimung, Schärfe, Topf"
            />
            <span className="block text-xs font-normal text-muted">Bis zu 8 Tags, mit Kommas getrennt.</span>
          </Field>
          <Field label="Stimmung (optional)">
            <Input
              value={form.mood}
              onChange={(event) => updateForm("mood", event.target.value)}
              maxLength={50}
              placeholder="z. B. zufrieden"
            />
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted">Nur die Notiz ist erforderlich. Datum und Titel kannst du freilassen.</p>
        <div className="mt-4 flex gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
          <Button type="submit" disabled={saving || loading}>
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

      <div className="space-y-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Tagebuchansicht">
          {views.map((item) => (
            <Button
              key={item.value}
              variant={view === item.value ? "primary" : "secondary"}
              className="px-3"
              aria-pressed={view === item.value}
              onClick={() => setView(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
          <Field label="Suchen">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted" aria-hidden="true" />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Titel, Notiz, Pflanze oder Tag …"
                className="pl-9"
              />
            </div>
          </Field>
          <Field label="Art filtern">
            <Select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="alle">Alle Arten</option>
              {JOURNAL_ENTRY_TYPES.map((entryType) => (
                <option key={entryType} value={entryType}>{JOURNAL_ENTRY_TYPE_LABELS[entryType]}</option>
              ))}
            </Select>
          </Field>
        </div>
        {hasFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">{visibleEntries.length} passende Einträge</p>
            <Button variant="secondary" className="min-h-9 px-3 py-1" onClick={resetFilters}>Filter zurücksetzen</Button>
          </div>
        )}
      </div>

      {loading && <p className="text-sm text-muted">Tagebuch wird geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && entries?.length === 0 && (
        <p className="text-sm text-muted">Noch keine Tagebucheinträge. Deine erste Erfahrung kann ganz ohne Datum sein.</p>
      )}
      {!loading && !error && entries && entries.length > 0 && visibleEntries.length === 0 && (
        <div className="rounded-2xl border border-line bg-white p-5 text-center">
          <p className="text-sm text-muted">Keine passenden Einträge gefunden.</p>
          <Button variant="secondary" className="mt-3" onClick={resetFilters}>Filter zurücksetzen</Button>
        </div>
      )}

      <div className="space-y-3">
        {visibleEntries.map((entry) => {
          const title = entryTitle(entry);
          return (
            <article
              key={entry.id}
              className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-sage-light px-2.5 py-1 text-xs font-medium text-forest">
                      {getJournalEntryTypeLabel(entry.entryType)}
                    </span>
                    <p className="text-xs text-muted">{entry.date ? formatDate(entry.date) : "Ohne Datum"}</p>
                  </div>
                  <h4 className="mt-2 break-words font-semibold text-forest">{title}</h4>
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
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="secondary"
                    className="px-2 py-1"
                    onClick={() => startEdit(entry)}
                    aria-label={`${title} bearbeiten`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="danger"
                    className="px-2 py-1"
                    onClick={() => void remove(entry)}
                    aria-label={`${title} löschen`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-ink">{entry.content}</p>
              {entry.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2" aria-label="Tags">
                  {entry.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-forest-soft">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              {entry.mood && <p className="mt-2 text-xs text-muted">Stimmung: {entry.mood}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
