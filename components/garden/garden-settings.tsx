"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { apiRequest } from "@/lib/client-api";

export function GardenSettings() {
  const { garden, refresh } = useAuth();
  const [value, setValue] = useState(garden?.gridCellSizeCm?.toString() ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await apiRequest("/api/garden", "PUT", { gridCellSizeCm: value ? Number(value) : null });
      await refresh();
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Der Maßstab konnte nicht gespeichert werden.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="rounded-[10px] border border-line bg-white p-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-forest">Plan-Einstellungen und Maßstab</summary>
      <form onSubmit={handleSubmit} className="mt-4 grid items-end gap-3 sm:grid-cols-[minmax(0,240px)_auto]">
        <Field label="Zentimeter pro Rasterfeld (optional)">
          <Input type="number" min={5} max={200} step={1} value={value} onChange={(event) => setValue(event.target.value)} placeholder="z. B. 25" disabled={saving} />
        </Field>
        <Button type="submit" variant="secondary" disabled={saving}>{saving ? "Speichere …" : "Maßstab speichern"}</Button>
      </form>
      <p className="mt-3 text-xs leading-5 text-muted">Ohne Maßstab zeigt der Plan Rasterfelder statt Zentimetern. Die Angabe wird nicht automatisch geschätzt.</p>
      {error && <p role="alert" className="mt-3 text-sm text-terracotta">{error}</p>}
      {saved && !error && <p role="status" className="mt-3 text-sm text-forest">Maßstab gespeichert.</p>}
    </details>
  );
}
