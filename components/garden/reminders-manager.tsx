"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { formatDate, today } from "@/lib/dates";
import { useResource } from "@/lib/use-resource";
import { reminderInputSchema } from "@/lib/validations";
import type { Reminder } from "@/types";

type ReminderForm = {
  title: string;
  date: string;
  type: string;
  priority: string;
  done: boolean;
};

function createEmptyForm(): ReminderForm {
  return { title: "", date: today(), type: "giessen", priority: "normal", done: false };
}

export function RemindersManager() {
  const { data: reminders, error, loading, reload } = useResource<Reminder[]>(
    "/api/reminders",
  );
  const [form, setForm] = useState<ReminderForm>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function updateForm(field: keyof ReminderForm, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = reminderInputSchema.safeParse(form);

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await apiRequest(
        "/api/reminders",
        editingId ? "PUT" : "POST",
        editingId ? { ...parsed.data, id: editingId } : parsed.data,
      );
      cancelEdit();
      await reload();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(reminder: Reminder) {
    setEditingId(reminder.id);
    setForm({
      title: reminder.title,
      date: reminder.date,
      type: reminder.type,
      priority: reminder.priority,
      done: reminder.done,
    });
    setFormError(null);
  }

  async function toggle(reminder: Reminder) {
    setFormError(null);

    try {
      await apiRequest("/api/reminders", "PUT", { id: reminder.id, done: !reminder.done });
      await reload();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Aktualisieren fehlgeschlagen.");
    }
  }

  async function remove(reminder: Reminder) {
    if (!window.confirm(`Erinnerung "${reminder.title}" löschen?`)) {
      return;
    }

    setFormError(null);

    try {
      await apiRequest("/api/reminders", "DELETE", { id: reminder.id });
      if (editingId === reminder.id) {
        cancelEdit();
      }
      await reload();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Löschen fehlgeschlagen.");
    }
  }

  const sortedReminders = [...(reminders ?? [])].sort(
    (a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date),
  );

  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-forest">Erinnerungen</h3>
        <p className="text-sm text-muted">
          Plane Gießen, Düngen, Ernte und Pflege im Blick.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Titel" className="lg:col-span-2">
            <Input
              value={form.title}
              onChange={(event) => updateForm("title", event.target.value)}
              placeholder="z. B. Tomaten gießen"
            />
          </Field>
          <Field label="Datum">
            <Input
              type="date"
              value={form.date}
              onChange={(event) => updateForm("date", event.target.value)}
            />
          </Field>
          <Field label="Typ">
            <Select
              value={form.type}
              onChange={(event) => updateForm("type", event.target.value)}
            >
              <option value="giessen">Gießen</option>
              <option value="duengen">Düngen</option>
              <option value="ernte">Ernte</option>
              <option value="pflege">Pflege</option>
              <option value="samen">Saatgut</option>
            </Select>
          </Field>
          <Field label="Priorität">
            <Select
              value={form.priority}
              onChange={(event) => updateForm("priority", event.target.value)}
            >
              <option value="niedrig">niedrig</option>
              <option value="normal">normal</option>
              <option value="hoch">hoch</option>
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={form.done}
              onChange={(event) => updateForm("done", event.target.checked)}
              className="h-6 w-6 rounded border-line lg:h-4 lg:w-4 text-forest focus:ring-forest-soft"
            />
            Erledigt
          </label>
        </div>
        <div className="mt-4 flex gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
          <Button type="submit" disabled={saving}>
            {saving ? "Speichern …" : editingId ? "Aktualisieren" : "Erinnerung hinzufügen"}
          </Button>
          {editingId && (
            <Button variant="secondary" onClick={cancelEdit}>
              Abbrechen
            </Button>
          )}
        </div>
        {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
      </form>

      {loading && <p className="text-sm text-muted">Erinnerungen werden geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && reminders?.length === 0 && (
        <p className="text-sm text-muted">Noch keine Erinnerungen.</p>
      )}

      <div className="space-y-3">
        {sortedReminders.map((reminder) => (
          <article
            key={reminder.id}
            className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={reminder.done}
                  onChange={() => void toggle(reminder)}
                  className="mt-1 h-6 w-6 rounded border-line lg:h-4 lg:w-4 text-forest focus:ring-forest-soft"
                  aria-label={`${reminder.title} als erledigt markieren`}
                />
                <div>
                  <h4
                    className={`font-semibold ${reminder.done ? "text-muted line-through" : "text-forest"}`}
                  >
                    {reminder.title}
                  </h4>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted">
                    <span>{formatDate(reminder.date)}</span>
                    <span className="rounded-full bg-sage-light px-2 py-0.5">{reminder.type}</span>
                    <span className="rounded-full bg-paper-deep px-2 py-0.5">
                      {reminder.priority}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  className="px-2 py-1"
                  onClick={() => startEdit(reminder)}
                  aria-label={`${reminder.title} bearbeiten`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="danger"
                  className="px-2 py-1"
                  onClick={() => void remove(reminder)}
                  aria-label={`${reminder.title} löschen`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
