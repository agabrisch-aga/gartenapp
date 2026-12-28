"use client";

import { Pencil, Trash2 } from "lucide-react";
import { CategorySelect } from "@/components/garden/category-select";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { getSeedStatus, revealSeedForm } from "@/lib/seeds";
import { useResource } from "@/lib/use-resource";
import { seedInputSchema } from "@/lib/validations";
import type { Seed } from "@/types";

type SeedForm = {
  name: string;
  category: string;
  variety: string;
  quantity: string;
  expiry: string;
  location: string;
};

function createEmptyForm(): SeedForm {
  return { name: "", category: "", variety: "", quantity: "1", expiry: "", location: "" };
}

const statusLabels = {
  expired: "abgelaufen",
  soon: "bald ablaufend",
  ok: "gut",
  unknown: "kein Datum",
} as const;

export function SeedsManager() {
  const { data: seeds, error, loading, reload } = useResource<Seed[]>("/api/seeds");
  const [form, setForm] = useState<SeedForm>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function updateForm(field: keyof SeedForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = seedInputSchema.safeParse({
      ...form,
      category: form.category || null,
      variety: form.variety || null,
      quantity: Number(form.quantity),
      expiry: form.expiry || null,
      location: form.location || null,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await apiRequest(
        "/api/seeds",
        editingId ? "PUT" : "POST",
        editingId ? { ...parsed.data, id: editingId } : parsed.data,
      );
      cancelEdit();
      await reload();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(seed: Seed) {
    setEditingId(seed.id);
    setForm({
      name: seed.name,
      category: seed.category ?? "",
      variety: seed.variety ?? "",
      quantity: String(seed.quantity),
      expiry: seed.expiry ?? "",
      location: seed.location ?? "",
    });
    setFormError(null);
    revealSeedForm(formRef.current);
  }

  async function remove(seed: Seed) {
    if (!window.confirm(`Saatgut "${seed.name}" löschen? Verknüpfte Pflanzen bleiben ohne Saatgut-Verknüpfung erhalten.`)) {
      return;
    }

    setFormError(null);

    try {
      await apiRequest("/api/seeds", "DELETE", { id: seed.id });
      if (editingId === seed.id) {
        cancelEdit();
      }
      await reload();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    }
  }

  const sortedSeeds = [...(seeds ?? [])].sort((a, b) => {
    if (!a.expiry && !b.expiry) {
      return a.name.localeCompare(b.name);
    }
    if (!a.expiry) {
      return 1;
    }
    if (!b.expiry) {
      return -1;
    }
    return a.expiry.localeCompare(b.expiry);
  });

  return (
    <div className="space-y-5">
      <Panel>
        <form ref={formRef} onSubmit={handleSubmit} aria-labelledby="seed-form-title">
          <h3 id="seed-form-title" aria-live="polite" className="mb-4 font-sans text-lg font-semibold text-forest">
            {editingId ? "Saatgut bearbeiten" : "Neues Saatgut"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Name">
              <Input
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                placeholder="z. B. Tomate Primabella"
              />
            </Field>
            <CategorySelect
              value={form.category}
              categories={(seeds ?? []).flatMap((seed) => seed.category ? [seed.category] : [])}
              onChange={(value) => updateForm("category", value)}
              disabled={saving}
            />
            <Field label="Sorte (optional)">
              <Input
                value={form.variety}
                maxLength={100}
                onChange={(event) => updateForm("variety", event.target.value)}
                placeholder="z. B. Primabella"
              />
            </Field>
            <Field label="Menge">
              <Input
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={(event) => updateForm("quantity", event.target.value)}
              />
            </Field>
            <Field label="Verfallsdatum (optional)">
              <Input
                type="date"
                value={form.expiry}
                onChange={(event) => updateForm("expiry", event.target.value)}
              />
            </Field>
            <Field label="Lagerort (optional)">
              <Input
                value={form.location}
                onChange={(event) => updateForm("location", event.target.value)}
                placeholder="z. B. Kühlschrank"
              />
            </Field>
          </div>
          <div className="mt-4 flex gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
            <Button type="submit" disabled={saving}>
              {saving ? "Speichern …" : editingId ? "Aktualisieren" : "Saatgut hinzufügen"}
            </Button>
            {editingId && (
              <Button variant="secondary" onClick={cancelEdit}>
                Abbrechen
              </Button>
            )}
          </div>
          {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
        </form>
      </Panel>

      {loading && <p className="text-sm text-muted">Saatgut wird geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && sortedSeeds.length === 0 && (
        <p className="text-sm text-muted">Noch kein Saatgut angelegt.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sortedSeeds.map((seed) => {
          const status = getSeedStatus(seed.expiry);
          return (
            <Panel key={seed.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-sans text-xl font-semibold text-forest">{seed.name}</h3>
                  <p className="mt-1 text-sm text-muted">{seed.quantity} Stück</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="secondary"
                    className="px-2 py-1"
                    onClick={() => startEdit(seed)}
                    aria-label={`${seed.name} bearbeiten`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="danger"
                    className="px-2 py-1"
                    onClick={() => void remove(seed)}
                    aria-label={`${seed.name} löschen`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                <StatusBadge tone={status === "expired" ? "ripe" : status === "ok" ? "growing" : "neutral"}>
                  {statusLabels[status]}
                </StatusBadge>
                {seed.category && <span className="rounded-full bg-sage-light px-2 py-1 text-forest">{seed.category}</span>}
                {seed.variety && <span>Sorte: {seed.variety}</span>}
                {seed.expiry && <span>{formatDate(seed.expiry)}</span>}
                {seed.location && <span>· {seed.location}</span>}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
