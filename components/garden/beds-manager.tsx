"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { useResource } from "@/lib/use-resource";
import { bedInputSchema } from "@/lib/validations";
import type { BedWithPlants } from "@/types";

const emptyForm = { name: "", color: "#059669" };

export function BedsManager() {
  const { data: beds, error, loading, reload } = useResource<BedWithPlants[]>("/api/beds");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = bedInputSchema.safeParse(form);

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await apiRequest(
        "/api/beds",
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

  function startEdit(bed: BedWithPlants) {
    setEditingId(bed.id);
    setForm({ name: bed.name, color: bed.color });
    setFormError(null);
  }

  async function remove(bed: BedWithPlants) {
    if (!window.confirm(`Beet "${bed.name}" und alle enthaltenen Pflanzen löschen?`)) {
      return;
    }

    setFormError(null);

    try {
      await apiRequest("/api/beds", "DELETE", { id: bed.id });
      if (editingId === bed.id) {
        cancelEdit();
      }
      await reload();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Löschen fehlgeschlagen.");
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-forest">Beete</h3>
        <p className="text-sm text-muted">
          Lege Beete an und behalte den Überblick über die enthaltenen Pflanzen.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
          <Field label="Name">
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="z. B. Tomatenbeet"
            />
          </Field>
          <Field label="Farbe">
            <Input
              type="color"
              value={form.color}
              onChange={(event) => setForm({ ...form, color: event.target.value })}
              className="h-10 p-1"
            />
          </Field>
          <div className="flex gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
            <Button type="submit" disabled={saving}>
              {saving ? "Speichern …" : editingId ? "Aktualisieren" : "Beet hinzufügen"}
            </Button>
            {editingId && (
              <Button variant="secondary" onClick={cancelEdit}>
                Abbrechen
              </Button>
            )}
          </div>
        </div>
        {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
      </form>

      {loading && <p className="text-sm text-muted">Beete werden geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && beds?.length === 0 && (
        <p className="text-sm text-muted">Noch keine Beete angelegt.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {beds?.map((bed) => (
          <article
            key={bed.id}
            className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-4 w-4 rounded-full"
                  style={{ backgroundColor: bed.color }}
                />
                <h4 className="font-semibold text-forest">{bed.name}</h4>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  className="px-2 py-1"
                  onClick={() => startEdit(bed)}
                  aria-label={`${bed.name} bearbeiten`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="danger"
                  className="px-2 py-1"
                  onClick={() => void remove(bed)}
                  aria-label={`${bed.name} löschen`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <p className="mt-2 text-sm text-muted">{bed.plants.length} Pflanze(n)</p>
            <p className="mt-1 text-xs text-muted">
              Angelegt am {formatDate(bed.createdAt)}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
