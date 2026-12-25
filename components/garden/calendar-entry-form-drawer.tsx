"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { harvestInputSchema, reminderInputSchema } from "@/lib/validations";
import type { HarvestEntryWithPlant, Plant, Reminder } from "@/types";

export type CalendarEntryFormEntry =
  | { kind: "reminder"; entry: Reminder }
  | { kind: "harvest"; entry: HarvestEntryWithPlant };

type FormValue = {
  title: string;
  date: string;
  type: string;
  priority: string;
  done: boolean;
  plantId: string;
  quantity: string;
  notes: string;
};

export function CalendarEntryFormDrawer({
  entry,
  plants,
  onClose,
  onSaved,
}: {
  entry: CalendarEntryFormEntry;
  plants: Plant[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initial: FormValue = entry.kind === "reminder" ? {
    title: entry.entry.title,
    date: entry.entry.date,
    type: entry.entry.type,
    priority: entry.entry.priority,
    done: entry.entry.done,
    plantId: "",
    quantity: "",
    notes: "",
  } : {
    title: "",
    date: entry.entry.date,
    type: "ernte",
    priority: "normal",
    done: false,
    plantId: entry.entry.plantId,
    quantity: String(entry.entry.quantity),
    notes: entry.entry.notes ?? "",
  };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const title = entry.kind === "reminder" ? "Erinnerung bearbeiten" : "Ernte-Eintrag bearbeiten";

  function updateForm(field: keyof FormValue, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (entry.kind === "reminder") {
      const parsed = reminderInputSchema.safeParse({
        title: form.title,
        date: form.date,
        type: form.type,
        priority: form.priority,
        done: form.done,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
        return;
      }
      setSaving(true);
      try {
        await apiRequest("/api/reminders", "PUT", { ...parsed.data, id: entry.entry.id });
        await onSaved();
        onClose();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
      } finally {
        setSaving(false);
      }
      return;
    }

    const parsed = harvestInputSchema.safeParse({
      plantId: form.plantId,
      date: form.date,
      quantity: Number(form.quantity),
      notes: form.notes || null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      return;
    }
    setSaving(true);
    try {
      await apiRequest("/api/harvest", "PUT", { ...parsed.data, id: entry.entry.id });
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const label = entry.kind === "reminder" ? `Erinnerung "${entry.entry.title}"` : `Ernte-Eintrag vom ${formatDate(entry.entry.date)}`;
    if (!window.confirm(`${label} löschen?`)) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await apiRequest(entry.kind === "reminder" ? "/api/reminders" : "/api/harvest", "DELETE", { id: entry.entry.id });
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  function requestClose() {
    if (!dirty || window.confirm("Ungespeicherte Eingaben verwerfen?")) {
      onClose();
    }
  }

  return (
    <FormDrawer open title={title} description="Ändere den eigenen Kalendereintrag oder lösche ihn." dirty={dirty} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={saving || deleting} className="space-y-4">
          {entry.kind === "reminder" ? (
            <>
              <Field label="Titel">
                <Input data-autofocus value={form.title} onChange={(event) => updateForm("title", event.target.value)} required maxLength={100} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Datum">
                  <Input type="date" value={form.date} onChange={(event) => updateForm("date", event.target.value)} required />
                </Field>
                <Field label="Typ">
                  <Select value={form.type} onChange={(event) => updateForm("type", event.target.value)}>
                    <option value="giessen">Gießen</option>
                    <option value="duengen">Düngen</option>
                    <option value="ernte">Ernte</option>
                    <option value="pflege">Pflege</option>
                    <option value="samen">Saatgut</option>
                  </Select>
                </Field>
                <Field label="Priorität">
                  <Select value={form.priority} onChange={(event) => updateForm("priority", event.target.value)}>
                    <option value="niedrig">Niedrig</option>
                    <option value="normal">Normal</option>
                    <option value="hoch">Hoch</option>
                  </Select>
                </Field>
                <label className="flex min-h-11 items-center gap-2 self-end text-sm font-medium text-ink">
                  <input type="checkbox" checked={form.done} onChange={(event) => updateForm("done", event.target.checked)} className="h-5 w-5 accent-forest" />
                  Erledigt
                </label>
              </div>
            </>
          ) : (
            <>
              <Field label="Pflanze">
                <Select data-autofocus value={form.plantId} onChange={(event) => updateForm("plantId", event.target.value)} required>
                  <option value="">Pflanze auswählen</option>
                  {plants.map((plant) => <option key={plant.id} value={plant.id}>{plant.emoji} {plant.name}</option>)}
                </Select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Datum">
                  <Input type="date" value={form.date} onChange={(event) => updateForm("date", event.target.value)} required />
                </Field>
                <Field label="Menge in kg">
                  <Input type="number" min="0" step="0.1" value={form.quantity} onChange={(event) => updateForm("quantity", event.target.value)} required />
                </Field>
              </div>
              <Field label="Notiz (optional)">
                <Input value={form.notes} onChange={(event) => updateForm("notes", event.target.value)} maxLength={500} />
              </Field>
            </>
          )}
        </fieldset>

        {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}
        <div className="flex flex-wrap gap-3 border-t border-line pt-5">
          <Button type="submit" disabled={saving || deleting}>{saving ? "Speichere …" : "Änderungen speichern"}</Button>
          <Button variant="secondary" onClick={requestClose} disabled={saving || deleting}>Abbrechen</Button>
        </div>
        <div className="border-t border-line pt-5">
          <Button variant="secondary" className="text-terracotta" onClick={() => void remove()} disabled={saving || deleting}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleting ? "Lösche …" : "Eintrag löschen"}
          </Button>
        </div>
      </form>
    </FormDrawer>
  );
}
