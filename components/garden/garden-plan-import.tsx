"use client";

import Link from "next/link";
import { CheckCircle2, Download, FileUp, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import {
  getDefaultSelectedKeys,
  getSelectedGardenPlanItems,
} from "@/lib/garden-plan";
import type {
  GardenPlan,
  GardenPlanImportResult,
  GardenPlanItemKind,
  GardenPlanPreview,
  GardenPlanPreviewItem,
  GardenPlanPreviewResponse,
} from "@/lib/garden-plan";

const groups: Array<{ kind: GardenPlanItemKind; label: string }> = [
  { kind: "bed", label: "Beete" },
  { kind: "plant", label: "Pflanzen" },
  { kind: "reminder", label: "Erinnerungen" },
  { kind: "seed", label: "Saatgut" },
];

const countLabels = {
  beds: "Beete",
  plants: "Pflanzen",
  reminders: "Erinnerungen",
  seeds: "Saatgut",
};

function getDuplicateLabel(item: GardenPlanPreviewItem) {
  if (item.duplicate === "file") {
    return item.kind === "bed"
      ? "Duplikat in der Datei – mit dem ersten Beet zusammengeführt"
      : "Duplikat in der Datei – wird übersprungen";
  }
  if (item.duplicate === "existing") {
    return item.kind === "bed"
      ? "Vorhanden – neue Pflanzen werden hier ergänzt"
      : "Bereits vorhanden – wird übersprungen";
  }
  return null;
}

export function GardenPlanImport() {
  const [inputKey, setInputKey] = useState(0);
  const [fileName, setFileName] = useState("");
  const [plan, setPlan] = useState<GardenPlan | null>(null);
  const [preview, setPreview] = useState<GardenPlanPreview | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<"preview" | "import" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GardenPlanImportResult | null>(null);

  const selectedItems = preview ? getSelectedGardenPlanItems(preview.items, selected) : [];

  function reset() {
    setInputKey((current) => current + 1);
    setFileName("");
    setPlan(null);
    setPreview(null);
    setSelected(new Set());
    setError(null);
    setResult(null);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setFileName(file.name);
    setPlan(null);
    setPreview(null);
    setSelected(new Set());
    setResult(null);
    setError(null);

    if (file.size > 1_000_000) {
      setError("Die Importdatei ist größer als 1 MB.");
      return;
    }

    setBusy("preview");
    try {
      const text = await file.text();
      let data: unknown;
      try {
        data = JSON.parse(text) as unknown;
      } catch {
        throw new Error("Die Datei enthält kein gültiges JSON.");
      }

      const response = (await apiRequest("/api/import", "POST", {
        action: "preview",
        plan: data,
      })) as GardenPlanPreviewResponse;
      setPlan(response.plan);
      setPreview(response.preview);
      setSelected(getDefaultSelectedKeys(response.preview.items));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Datei konnte nicht gelesen werden.");
    } finally {
      setBusy(null);
    }
  }

  function isDisabled(item: GardenPlanPreviewItem) {
    if (busy !== null || item.duplicate === "file") {
      return true;
    }
    if (item.kind !== "bed" && item.duplicate === "existing") {
      return true;
    }
    return item.kind === "plant" && item.parentKey !== null && !selected.has(item.parentKey);
  }

  function toggleItem(item: GardenPlanPreviewItem) {
    if (!preview || isDisabled(item)) {
      return;
    }

    setSelected((current) => {
      const next = new Set(current);
      if (next.has(item.key)) {
        next.delete(item.key);
      } else {
        next.add(item.key);
      }

      if (item.kind === "bed") {
        for (const child of preview.items) {
          if (child.kind !== "plant" || child.parentKey !== item.key) {
            continue;
          }
          if (next.has(item.key) && child.duplicate === null) {
            next.add(child.key);
          } else {
            next.delete(child.key);
          }
        }
      }
      return next;
    });
  }

  async function handleImport() {
    if (!plan || !preview || selectedItems.length === 0) {
      return;
    }

    setBusy("import");
    setError(null);
    setResult(null);
    try {
      const response = (await apiRequest("/api/import", "POST", {
        action: "import",
        plan,
        selected: Array.from(selected),
      })) as GardenPlanImportResult;
      setResult(response);
      setInputKey((current) => current + 1);
      setFileName("");
      setPlan(null);
      setPreview(null);
      setSelected(new Set());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Der Import ist fehlgeschlagen.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <Panel>
        <div className="rounded-2xl bg-sage-light p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-forest">
              <Download className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-serif text-xl font-semibold text-forest">Mit deiner KI zum Gartenplan</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Der Prompt führt deine KI durch ein Interview. Am Ende erstellt sie die passende JSON-Datei für diesen Import.
              </p>
            </div>
          </div>
          <ol className="mt-4 grid gap-2 text-xs leading-relaxed text-forest-soft sm:grid-cols-4">
            <li className="rounded-xl bg-white/70 p-3"><strong>1.</strong> Prompt herunterladen</li>
            <li className="rounded-xl bg-white/70 p-3"><strong>2.</strong> Bei deiner KI einfügen</li>
            <li className="rounded-xl bg-white/70 p-3"><strong>3.</strong> Interview führen und JSON speichern</li>
            <li className="rounded-xl bg-white/70 p-3"><strong>4.</strong> Datei hier hochladen</li>
          </ol>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <a
              href="/gartenplan-ki-prompt.md"
              download
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-soft"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Interview-Prompt herunterladen
            </a>
            <a
              href="/gartenplan-beispiel.json"
              download
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-paper"
            >
              Beispiel-JSON herunterladen
            </a>
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-light text-forest">
            <FileUp className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-serif text-xl font-semibold text-forest">Gartenplan hochladen</h3>
            <p className="mt-1 text-sm text-muted">JSON-Datei bis 1 MB. Es wird zunächst nichts gespeichert.</p>
          </div>
        </div>
        <div className="mt-4">
          <Field label="JSON-Datei">
            <Input
              key={inputKey}
              type="file"
              accept="application/json,.json"
              onChange={(event) => void handleFile(event)}
              disabled={busy !== null}
            />
          </Field>
        </div>
        {fileName && <p className="mt-3 break-all text-xs text-muted">Datei: {fileName}</p>}
        {busy === "preview" && <p className="mt-3 text-sm text-muted">Plan wird geprüft …</p>}
        {error && <p role="alert" className="mt-3 text-sm text-terracotta">{error}</p>}
        {(plan || preview) && (
          <Button variant="secondary" className="mt-4" onClick={reset} disabled={busy !== null}>
            Zurücksetzen
          </Button>
        )}
      </Panel>

      {result && (
        <Panel>
          <div role="status" className="flex items-start gap-3">
            <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-forest" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h3 className="font-serif text-xl font-semibold text-forest">Import abgeschlossen</h3>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {groups.map((group) => {
                  const key = `${group.kind}s` as keyof typeof countLabels;
                  return (
                    <div key={group.kind} className="rounded-xl bg-sage-light p-3 text-center">
                      <strong className="block font-serif text-2xl text-forest">{result.inserted[key]}</strong>
                      <span className="text-xs text-muted">{countLabels[key]}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-sm text-muted">
                {result.reusedBeds} vorhandene Beete wiederverwendet · {result.skippedDuplicates} Duplikate übersprungen.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-forest">
                <Link href="/beete" className="inline-flex min-h-11 items-center hover:underline">Beete ansehen</Link>
                <Link href="/erinnerungen" className="inline-flex min-h-11 items-center hover:underline">Erinnerungen ansehen</Link>
                <Link href="/samen" className="inline-flex min-h-11 items-center hover:underline">Saatgut ansehen</Link>
              </div>
            </div>
          </div>
        </Panel>
      )}

      {preview && (
        <>
          <Panel>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-serif text-xl font-semibold text-forest">Import-Vorschau</h3>
                <p className="mt-1 text-sm text-muted">
                  {preview.duplicates} mögliche Duplikate erkannt. Vorhandene Daten werden nicht überschrieben.
                </p>
              </div>
              {plan?.year && <span className="rounded-full bg-sage-light px-3 py-1 text-xs font-semibold text-forest">Planjahr {plan.year}</span>}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {groups.map((group) => {
                const key = `${group.kind}s` as keyof typeof countLabels;
                return (
                  <div key={group.kind} className="rounded-xl border border-line p-3 text-center">
                    <strong className="block font-serif text-2xl text-forest">{preview.counts[key]}</strong>
                    <span className="text-xs text-muted">{countLabels[key]}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button
                variant="secondary"
                onClick={() => setSelected(getDefaultSelectedKeys(preview.items))}
                disabled={busy !== null}
              >
                Alle neuen auswählen
              </Button>
              <Button variant="secondary" onClick={() => setSelected(new Set())} disabled={busy !== null}>
                Auswahl leeren
              </Button>
            </div>
          </Panel>

          <div className="space-y-4">
            {groups.map((group) => {
              const items = preview.items.filter((item) => item.kind === group.kind);
              if (items.length === 0) {
                return null;
              }
              return (
                <section key={group.kind} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <h3 className="font-semibold text-forest">{group.label}</h3>
                    <span className="rounded-full bg-paper-deep px-2.5 py-1 text-xs text-muted">{items.length}</span>
                  </div>
                  <ul className="max-h-96 divide-y divide-line/70 overflow-y-auto">
                    {items.map((item) => {
                      const disabled = isDisabled(item);
                      const duplicateLabel = getDuplicateLabel(item);
                      return (
                        <li key={item.key} className={item.kind === "plant" ? "bg-paper/40 pl-4" : ""}>
                          <label className={`flex min-h-14 items-start gap-3 p-3 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                            <input
                              type="checkbox"
                              className="mt-1 h-5 w-5 shrink-0 accent-forest"
                              checked={selected.has(item.key)}
                              disabled={disabled}
                              onChange={() => toggleItem(item)}
                              aria-label={`${item.label} ${selected.has(item.key) ? "abwählen" : "auswählen"}`}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-sm font-semibold text-ink">{item.label}</span>
                              <span className="mt-1 block text-xs leading-relaxed text-muted">{item.detail}</span>
                              {duplicateLabel && (
                                <span className="mt-2 inline-flex rounded-full bg-terracotta-light px-2.5 py-1 text-[11px] font-semibold text-terracotta-dark">
                                  {duplicateLabel}
                                </span>
                              )}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          <Panel>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted" aria-live="polite">
                <strong className="text-forest">{selectedItems.length}</strong> neue Einträge zum Import ausgewählt.
              </p>
              <Button
                onClick={() => void handleImport()}
                disabled={busy !== null || selectedItems.length === 0}
                className="w-full sm:w-auto"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {busy === "import" ? "Import läuft …" : "Auswahl importieren"}
              </Button>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
