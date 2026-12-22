"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import { apiRequest } from "@/lib/client-api";
import { bedInputSchema } from "@/lib/validations";
import type { BedWithPlants } from "@/types";

export function BedForm({
  bed,
  onClose,
  onSaved,
}: {
  bed?: BedWithPlants | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initial = { name: bed?.name ?? "", color: bed?.color ?? "#059669" };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirty = form.name !== initial.name || form.color !== initial.color;

  function requestClose() {
    if (!dirty || window.confirm("Ungespeicherte Eingaben verwerfen?")) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = bedInputSchema.safeParse(form);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      setError(null);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await apiRequest("/api/beds", bed ? "PUT" : "POST", bed ? { ...parsed.data, id: bed.id } : parsed.data);
      await onSaved();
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
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <FormDrawer open title={bed ? "Beet bearbeiten" : "Neues Beet"} description="Name und Farbe für deinen Gartenplan." dirty={dirty} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={saving || deleting} className="space-y-5">
          <Field label="Name">
            <Input
              data-autofocus
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="z. B. Kräuterbeet"
              required
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "bed-name-error" : undefined}
            />
          </Field>
          {fieldErrors.name && <p id="bed-name-error" role="alert" className="-mt-3 text-sm text-terracotta">{fieldErrors.name}</p>}
          <Field label="Farbetikett">
            <Input type="color" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} className="h-12 p-1" />
          </Field>
          {fieldErrors.color && <p role="alert" className="text-sm text-terracotta">{fieldErrors.color}</p>}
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
