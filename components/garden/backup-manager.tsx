"use client";

import Link from "next/link";
import { Download, FileUp, RotateCcw } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import type { BackupCounts, BackupPreview, GardenBackup } from "@/lib/garden-backup";

const countLabels: Array<{ key: keyof BackupCounts; label: string }> = [
  { key: "beds", label: "Beete" },
  { key: "paths", label: "Wege & Objekte" },
  { key: "plants", label: "Pflanzen" },
  { key: "reminders", label: "Erinnerungen" },
  { key: "journalEntries", label: "Tagebuch" },
  { key: "harvestEntries", label: "Ernten" },
  { key: "seeds", label: "Saatgut" },
  { key: "photos", label: "Foto-Metadaten" },
];

type PreviewResponse = {
  preview: BackupPreview;
  exportedAt: string;
  gardenName: string;
  targetGridRows: number;
  targetGridColumns: number;
};

type RestoreResult = {
  inserted: BackupCounts;
  skippedDuplicates: BackupCounts;
  skippedPhotos: number;
  settingsApplied: boolean;
};

export function BackupManager() {
  const [inputKey, setInputKey] = useState(0);
  const [fileName, setFileName] = useState("");
  const [backup, setBackup] = useState<GardenBackup | null>(null);
  const [previewResponse, setPreviewResponse] = useState<PreviewResponse | null>(null);
  const [applySettings, setApplySettings] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState<"preview" | "restore" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RestoreResult | null>(null);
  const preview = previewResponse?.preview ?? null;
  const blocked = Boolean(preview && (preview.collisions.length > 0 || preview.ambiguousNames.length > 0));
  const insertTotal = preview
    ? countLabels.reduce((total, { key }) => total + preview.insert[key], 0)
    : 0;

  function reset() {
    setInputKey((current) => current + 1);
    setFileName("");
    setBackup(null);
    setPreviewResponse(null);
    setApplySettings(false);
    setConfirmed(false);
    setError(null);
    setResult(null);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    reset();
    setFileName(file.name);
    if (file.size > 5_000_000) {
      setError("Die Backup-Datei ist größer als 5 MB.");
      return;
    }
    setBusy("preview");
    try {
      let data: GardenBackup;
      try {
        data = JSON.parse(await file.text()) as GardenBackup;
      } catch {
        throw new Error("Die Datei enthält kein gültiges JSON.");
      }
      const response = await apiRequest("/api/backup/restore", "POST", {
        action: "preview",
        backup: data,
        applySettings: false,
      }) as PreviewResponse;
      setBackup(data);
      setPreviewResponse(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Backup-Datei konnte nicht gelesen werden.");
    } finally {
      setBusy(null);
    }
  }

  async function handleRestore() {
    if (!backup || !confirmed) {
      return;
    }
    setBusy("restore");
    setError(null);
    try {
      const response = await apiRequest("/api/backup/restore", "POST", {
        action: "restore",
        backup,
        applySettings,
        confirmed: true,
      }) as RestoreResult;
      setResult(response);
      setPreviewResponse(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Wiederherstellung ist fehlgeschlagen.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-forest">Backup herunterladen</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Die JSON-Datei enthält Garten-Einstellungen, Beete, Wege und weitere Objekte, Pflanzen, Erinnerungen, Tagebuch, Ernten, Saatgut und Foto-Metadaten.
            </p>
          </div>
          <a
            href="/api/backup"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-[18px] py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-paper"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> Backup herunterladen
          </a>
        </div>
        <p className="rounded-[10px] bg-paper-deep p-3 text-xs leading-5 text-muted">
          Keine Base64-Bilddateien, Passwörter, Sitzungen oder API-Keys. Foto-Metadaten werden exportiert, die Bilder selbst können nicht wiederhergestellt werden. Die Datei kann persönliche Garten-, Tagebuch- und Standortdaten enthalten und sollte sicher aufbewahrt werden.
        </p>
      </Panel>

      <Panel className="space-y-5">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-forest">Backup wiederherstellen</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Zuerst erscheint eine Vorschau. Erst danach und nach deiner ausdrücklichen Bestätigung werden fehlende Einträge ergänzt.</p>
        </div>
        <Field label="JSON-Backup auswählen">
          <Input key={inputKey} type="file" accept="application/json,.json" onChange={(event) => void handleFile(event)} disabled={busy !== null} />
        </Field>
        {fileName && <p className="text-sm text-muted">Datei: {fileName}</p>}
        {busy === "preview" && <p role="status" className="text-sm text-muted">Backup wird geprüft …</p>}
        {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}

        {preview && previewResponse && backup && (
          <div className="space-y-5">
            <div className="rounded-[10px] border border-line p-4">
              <h3 className="font-semibold text-forest">Vorschau für „{previewResponse.gardenName}“</h3>
              <p className="mt-1 text-xs text-muted">Export: {new Date(previewResponse.exportedAt).toLocaleString("de-DE")} · Zielraster: {previewResponse.targetGridColumns} × {previewResponse.targetGridRows} Felder</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 font-medium">Bereich</th><th className="py-2 font-medium">Neu</th><th className="py-2 font-medium">Vorhanden / übersprungen</th></tr></thead>
                  <tbody>
                    {countLabels.map(({ key, label }) => (
                      <tr key={key} className="border-b border-line/60 last:border-0"><td className="py-2">{label}</td><td className="py-2 font-semibold text-forest">{preview.insert[key]}</td><td className="py-2 text-muted">{preview.duplicates[key]}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {preview.collisions.length > 0 && (
              <div role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">
                <p className="font-semibold">Layout-Konflikte verhindern den Restore:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">{preview.collisions.map((collision) => <li key={collision}>{collision}</li>)}</ul>
              </div>
            )}
            {preview.ambiguousNames.length > 0 && (
              <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">Mehrdeutige vorhandene Namen: {preview.ambiguousNames.join(", ")}</p>
            )}
            {preview.photosSkipped > 0 && (
              <p className="rounded-[10px] bg-gold/15 p-3 text-sm leading-6 text-forest">{preview.photosSkipped} Foto-Metadatensätze sind im Backup enthalten. Die zugehörigen Bilddateien fehlen und werden nicht wiederhergestellt.</p>
            )}

            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-forest" checked={applySettings} onChange={(event) => setApplySettings(event.target.checked)} disabled={!preview.settingsChanged || busy !== null} />
              <span><strong>Garten-Einstellungen überschreiben</strong><br /><span className="text-muted">Nur bei ausdrücklicher Auswahl. Rastergröße, Metermaße und Standort werden ersetzt; der Gartenname bleibt unverändert. Standard ist aus.</span></span>
            </label>
            {!preview.settingsChanged && <p className="-mt-3 text-xs text-muted">Die Garten-Einstellungen entsprechen bereits denen im Backup.</p>}

            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-forest" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} disabled={blocked || busy !== null} />
              <span>Ich möchte die fehlenden Einträge jetzt hinzufügen. Vorhandene Daten werden nicht gelöscht{applySettings ? "; nur die ausdrücklich ausgewählten Garten-Einstellungen werden überschrieben" : " oder überschrieben"}.</span>
            </label>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void handleRestore()} disabled={blocked || !confirmed || busy !== null || (insertTotal === 0 && !applySettings)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> {busy === "restore" ? "Wiederherstellung läuft …" : "Backup jetzt wiederherstellen"}
              </Button>
              <Button variant="secondary" onClick={reset} disabled={busy !== null}>Andere Datei wählen</Button>
            </div>
            <p className="text-xs leading-5 text-muted">Der Server prüft Bestand, Duplikate, Layouts und Einstellungen beim Restore erneut in einer Transaktion.</p>
          </div>
        )}

        {result && (
          <div className="space-y-4 rounded-[10px] border border-forest/20 bg-sage-light p-4" role="status">
            <h3 className="font-serif text-xl font-semibold text-forest">Wiederherstellung abgeschlossen</h3>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {countLabels.map(({ key, label }) => <li key={key}>{label}: <strong>{result.inserted[key]}</strong> neu, {result.skippedDuplicates[key]} übersprungen</li>)}
            </ul>
            <p className="text-sm">{result.skippedPhotos} Foto-Metadatensätze ohne Bilddateien übersprungen. {result.settingsApplied ? "Garten-Einstellungen wurden überschrieben." : "Garten-Einstellungen blieben unverändert."}</p>
            <Link href="/beete?ansicht=plan" className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4">Gartenplan ansehen</Link>
          </div>
        )}
      </Panel>

      <Panel className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <FileUp className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p>Für einen KI-Plan ohne vollständige Sicherungsdaten kannst du weiterhin den <Link href="/import" className="font-semibold text-forest underline underline-offset-4">Plan-Import</Link> verwenden.</p>
      </Panel>
    </div>
  );
}
