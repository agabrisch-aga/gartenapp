"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { BedPlan } from "@/components/garden/bed-plan";
import { LayoutFields } from "@/components/garden/layout-fields";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import {
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  BED_MAX_HEIGHT,
  BED_MIN_WIDTH,
  findAvailableBedLayout,
  PATH_MAX_HEIGHT,
  PATH_MIN_WIDTH,
} from "@/lib/bed-layout";
import { apiRequest } from "@/lib/client-api";
import {
  findPhotoPlanCollisions,
  getPhotoPlanGridError,
  photoElementToLayout,
  photoPlanSchema,
  type PhotoPlan,
  type PhotoPlanElement,
  type PhotoPlanPlant,
} from "@/lib/garden-photo";
import {
  formatGridLength,
  getGardenPlanEntries,
  layoutToFormValue,
  type LayoutFormValue,
} from "@/lib/garden-plan-layout";
import { suggestPlantEmoji } from "@/lib/plant-emoji";
import { useResource } from "@/lib/use-resource";
import type { BedWithPlants, GardenPath } from "@/types";

const confidenceLabels = { hoch: "Sicher", mittel: "Mittel", niedrig: "Unsicher" } as const;

function normalizeName(value: string) {
  return value.trim().toLocaleLowerCase("de");
}

function proposalBeds(plan: PhotoPlan): BedWithPlants[] {
  return plan.elements.flatMap((element) => element.elementType === "bed" ? [{
    id: element.id,
    gardenId: "proposal",
    name: element.name,
    color: element.color,
    layoutX: element.layoutX,
    layoutY: element.layoutY,
    layoutWidth: element.layoutWidth,
    layoutHeight: element.layoutHeight,
    rotation: 0,
    sunExposure: null,
    soilMoisture: null,
    soilType: null,
    wateringEnabled: true,
    createdAt: "",
    updatedAt: "",
    plants: element.plants.map((plant, index) => ({
      id: plant.id ?? `${element.id}-plant-${index}`,
      gardenId: "proposal",
      name: plant.name,
      emoji: plant.emoji,
      bedId: element.id,
      locationType: "beet",
      planted: "2026-01-01",
      bedUntil: null,
      harvestStart: null,
      harvestEnd: null,
      waterNeeds: "mittel",
      status: "gepflanzt",
      sunNeed: null,
      height: null,
      spacing: null,
      companion: null,
      category: null,
      variety: null,
      seedId: null,
      createdAt: "",
      updatedAt: "",
    })),
  }] : []);
}

function proposalPaths(plan: PhotoPlan): GardenPath[] {
  return plan.elements.flatMap((element) => element.elementType === "path" ? [{
    id: element.id,
    gardenId: "proposal",
    name: element.name,
    surface: element.surface,
    objectType: "path",
    volumeLiters: null,
    containerBedId: null,
    containerObjectId: null,
    color: "#D7CDBB",
    rotation: 0,
    layoutX: element.layoutX,
    layoutY: element.layoutY,
    layoutWidth: element.layoutWidth,
    layoutHeight: element.layoutHeight,
    createdAt: "",
    updatedAt: "",
  }] : []);
}

export function PhotoPlanAssistant() {
  const router = useRouter();
  const { garden, apiKey } = useAuth();
  const beds = useResource<BedWithPlants[]>("/api/beds");
  const paths = useResource<GardenPath[]>("/api/paths");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [notes, setNotes] = useState("");
  const [plan, setPlan] = useState<PhotoPlan | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editorId, setEditorId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gridRows = garden?.gridRows ?? BED_GRID_MAX_ROWS;
  const gridColumns = garden?.gridColumns ?? BED_GRID_COLUMNS;

  useEffect(() => () => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
    }
  }, []);

  function chooseFile(nextFile: File | null) {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
    }
    const nextUrl = nextFile ? URL.createObjectURL(nextFile) : null;
    previewRef.current = nextUrl;
    setPreviewUrl(nextUrl);
    setFile(nextFile);
    setPlan(null);
    setSelected(new Set());
    setEditorId(null);
    setError(null);
  }

  function reset() {
    chooseFile(null);
    setConsent(false);
    setNotes("");
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !consent) {
      setError("Bitte wähle ein Foto und bestätige die externe Bildverarbeitung.");
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("image", file);
      body.append("consent", "true");
      body.append("notes", notes);
      const response = await fetch("/api/garden-photo/analyse", { method: "POST", body });
      const data = (await response.json().catch(() => null)) as { plan?: unknown; error?: string } | null;
      if (!response.ok) {
        throw new Error(data?.error ?? "Die Foto-Analyse ist fehlgeschlagen.");
      }
      const nextPlan = photoPlanSchema.parse(data?.plan);
      const rowsError = getPhotoPlanGridError(nextPlan, gridRows, gridColumns);
      if (rowsError) {
        throw new Error(rowsError);
      }
      setPlan(nextPlan);
      setSelected(new Set(nextPlan.elements.map((element) => element.id)));
      setEditorId(nextPlan.elements[0]?.id ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Foto-Analyse ist fehlgeschlagen.");
    } finally {
      setAnalyzing(false);
    }
  }

  function updateElement(id: string, updates: Partial<PhotoPlanElement>) {
    setPlan((current) => current ? {
      ...current,
      elements: current.elements.map((element) => element.id === id ? { ...element, ...updates } : element),
    } : current);
  }

  function updateLayout(id: string, field: keyof LayoutFormValue, value: string) {
    updateElement(id, { [field]: Number(value) });
  }

  function updatePlant(elementId: string, plantIndex: number, updates: Partial<PhotoPlanPlant>) {
    const element = plan?.elements.find((item) => item.id === elementId);
    if (!element) return;
    updateElement(elementId, {
      plants: element.plants.map((plant, index) => index === plantIndex ? { ...plant, ...updates } : plant),
    });
  }

  function addPlant(elementId: string) {
    const element = plan?.elements.find((item) => item.id === elementId);
    if (!element) return;
    updateElement(elementId, {
      plants: [...element.plants, { id: crypto.randomUUID(), name: "Neue Pflanze", emoji: "🌱" }],
    });
  }

  function removePlant(elementId: string, plantIndex: number) {
    const element = plan?.elements.find((item) => item.id === elementId);
    if (!element) return;
    updateElement(elementId, { plants: element.plants.filter((_, index) => index !== plantIndex) });
  }

  function addElement(elementType: "bed" | "path") {
    if (!plan) return;
    const layout = findAvailableBedLayout(
      [
        ...getGardenPlanEntries(beds.data ?? [], paths.data ?? [], gridRows, gridColumns).map((entry) => entry.layout),
        ...plan.elements.map(photoElementToLayout),
      ],
      elementType === "bed" ? 4 : 2,
      elementType === "bed" ? 2 : 1,
      gridRows,
      gridColumns,
    );
    const id = crypto.randomUUID();
    const element: PhotoPlanElement = {
      id,
      elementType,
      name: elementType === "bed" ? "Neues Beet" : "Neuer Weg",
      color: "#059669",
      surface: "erde",
      ...layout,
      confidence: "niedrig",
      note: null,
      plants: [],
    };
    setPlan({ ...plan, elements: [...plan.elements, element] });
    setSelected((current) => new Set(current).add(id));
    setEditorId(id);
  }

  function removeElement(id: string) {
    if (!plan) return;
    setPlan({ ...plan, elements: plan.elements.filter((element) => element.id !== id) });
    setSelected((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    if (editorId === id) setEditorId(null);
  }

  function toggleSelected(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function importPlan() {
    if (!plan || selected.size === 0) return;
    const rowsError = getPhotoPlanGridError(plan, gridRows, gridColumns, selected);
    if (rowsError) {
      setError(rowsError);
      return;
    }
    setImporting(true);
    setError(null);
    try {
      await apiRequest("/api/garden-photo/import", "POST", { plan, selected: Array.from(selected) });
      router.push("/beete?ansicht=plan");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Der Plan konnte nicht importiert werden.");
    } finally {
      setImporting(false);
    }
  }

  const collisions = plan ? findPhotoPlanCollisions(plan, selected) : [];
  const planRowsError = plan ? getPhotoPlanGridError(plan, gridRows, gridColumns, selected) : null;
  const editor = plan?.elements.find((element) => element.id === editorId) ?? null;
  const duplicateName = (element: PhotoPlanElement) => element.elementType === "bed"
    ? (beds.data ?? []).some((bed) => normalizeName(bed.name) === normalizeName(element.name))
    : (paths.data ?? []).some((path) => normalizeName(path.name) === normalizeName(element.name));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">KI-Planungsassistent</p>
          <h1 className="mt-2 font-sans text-4xl font-semibold leading-10 text-forest sm:text-5xl sm:leading-[56px]">Plan aus Foto</h1>
          <p className="mt-2 max-w-2xl text-muted">Aus einem Gartenfoto wird ein überprüfbarer Vorschlag. Übernommen wird erst, was du ausdrücklich auswählst.</p>
        </div>
        <Link href="/beete?ansicht=plan" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">Zurück zum Gartenplan</Link>
      </header>

      {!plan ? (
        <Panel>
          <form onSubmit={analyze} className="space-y-5">
            <Field label="Gartenfoto">
              <Input type="file" accept="image/jpeg,image/png,image/webp" required onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} disabled={analyzing} />
            </Field>
            <p className="-mt-3 text-xs text-muted">JPEG, PNG oder WebP, höchstens 5 MB. Das Bild wird nicht dauerhaft gespeichert.</p>
            {previewUrl && (
              <Image src={previewUrl} alt="Vorschau des ausgewählten Gartenfotos" width={640} height={420} unoptimized className="max-h-80 w-full rounded-[10px] border border-line object-cover" />
            )}
            <Field label="Hinweise zum Foto (optional)">
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={500} rows={3} placeholder="z. B. Der Hauptweg ist etwa 80 cm breit." disabled={analyzing} />
            </Field>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-ink">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-forest" disabled={analyzing} />
              <span>Ich bestätige, dass dieses Bild zur Analyse an Mistral übertragen wird. Eine externe Verarbeitung findet erst nach dem Absenden statt.</span>
            </label>
            <div className="rounded-[10px] bg-paper-deep p-3 text-xs leading-5 text-muted">
              {garden
                ? `Feste Feldgröße: 1 Rasterfeld = ${formatGridLength(1, garden.gridCellSizeCm)}. Das Raster hat ${gridColumns} Spalten und ${gridRows} Zeilen.`
                : "Das Gartenraster wird geladen."}{" "}
              <Link href="/beete?ansicht=plan" className="font-semibold text-forest underline underline-offset-4">Im Gartenplan ändern</Link>
            </div>
            {!apiKey.configured && (
              <p className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">
                Für die Foto-Analyse wird ein Mistral-API-Key benötigt. <Link href="/konto" className="font-semibold underline underline-offset-4">Im Konto hinterlegen</Link>.
              </p>
            )}
            {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}
            <Button type="submit" disabled={analyzing || !file || !consent || !apiKey.configured}>
              {analyzing ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Camera className="h-4 w-4" aria-hidden="true" />}
              {analyzing ? "Foto wird analysiert …" : "Planvorschlag erstellen"}
            </Button>
          </form>
        </Panel>
      ) : (
        <>
          <Panel className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-sans text-2xl font-semibold text-forest">Vorschau prüfen</h2>
                <p className="mt-1 text-sm text-muted">{plan.summary || "Die KI hat einen schematischen Vorschlag erstellt."}</p>
              </div>
              <Button variant="secondary" onClick={reset}>Neues Foto</Button>
            </div>
            {plan.warnings.length > 0 && (
              <ul className="rounded-[10px] bg-terracotta-light p-3 text-sm leading-6 text-terracotta-dark">
                {plan.warnings.map((warning) => <li key={warning}>{warning}</li>)}
              </ul>
            )}
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(240px,0.6fr)_minmax(0,1.4fr)]">
              {previewUrl && <Image src={previewUrl} alt="Original des Gartenfotos" width={640} height={480} unoptimized className="max-h-96 w-full rounded-[10px] border border-line object-cover" />}
              <BedPlan
                beds={proposalBeds(plan)}
                paths={proposalPaths(plan)}
                selectedBedId={editorId}
                selectedPathId={editorId}
                onSelect={setEditorId}
                onSelectPath={setEditorId}
                gridCellSizeCm={garden?.gridCellSizeCm}
                gridRows={gridRows}
                gridColumns={gridColumns}
                showFullGrid={garden?.isDerived}
              />
            </div>
          </Panel>

          <Panel className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-2xl font-semibold text-forest">Elemente auswählen und korrigieren</h2>
                <p className="mt-1 text-sm text-muted">Nur ausgewählte Elemente werden importiert. Vorhandene Namen werden wiederverwendet.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => addElement("bed")}><Plus className="h-4 w-4" aria-hidden="true" /> Beet</Button>
                <Button variant="secondary" onClick={() => addElement("path")}><Plus className="h-4 w-4" aria-hidden="true" /> Weg</Button>
              </div>
            </div>
            <ul className="divide-y divide-line border-y border-line">
              {plan.elements.map((element) => (
                <li key={element.id} className="flex flex-wrap items-center gap-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(element.id)}
                    onChange={() => toggleSelected(element.id)}
                    className="h-5 w-5 shrink-0 accent-forest"
                    aria-label={`${element.name} importieren`}
                  />
                  <button type="button" onClick={() => setEditorId(element.id)} className="min-h-11 min-w-0 flex-1 text-left">
                    <span className="block break-words font-medium text-forest">{element.name}</span>
                    <span className="text-xs text-muted">{element.elementType === "bed" ? "Beet" : "Weg"} · {confidenceLabels[element.confidence]}{duplicateName(element) ? " · vorhanden, wird wiederverwendet" : ""}</span>
                  </button>
                  <Button variant="secondary" onClick={() => setEditorId(element.id)}>Bearbeiten</Button>
                </li>
              ))}
            </ul>
          </Panel>

          {editor && (
            <Panel className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-sans text-2xl font-semibold text-forest">{editor.name} bearbeiten</h2>
                <Button variant="secondary" className="text-terracotta" onClick={() => removeElement(editor.id)}><Trash2 className="h-4 w-4" aria-hidden="true" /> Vorschau entfernen</Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name">
                  <Input value={editor.name} onChange={(event) => updateElement(editor.id, { name: event.target.value })} maxLength={100} required />
                </Field>
                <Field label="Einschätzung">
                  <Select value={editor.confidence} onChange={(event) => updateElement(editor.id, { confidence: event.target.value as PhotoPlanElement["confidence"] })}>
                    <option value="hoch">Sicher</option>
                    <option value="mittel">Mittel</option>
                    <option value="niedrig">Unsicher</option>
                  </Select>
                </Field>
              </div>
              <LayoutFields
                value={layoutToFormValue(photoElementToLayout(editor))}
                onChange={(field, value) => updateLayout(editor.id, field, value)}
                minimumWidth={editor.elementType === "bed" ? BED_MIN_WIDTH : PATH_MIN_WIDTH}
                maximumHeight={editor.elementType === "bed" ? BED_MAX_HEIGHT : PATH_MAX_HEIGHT}
                gridRows={gridRows}
                gridColumns={gridColumns}
                gridCellSizeCm={garden?.gridCellSizeCm}
              />
              <Field label="Notiz (optional)">
                <Textarea value={editor.note ?? ""} onChange={(event) => updateElement(editor.id, { note: event.target.value })} maxLength={500} rows={2} />
              </Field>
              {editor.elementType === "bed" && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-forest">Pflanzen im Vorschlag</h3>
                  {editor.plants.map((plant, index) => (
                    <div key={plant.id ?? index} className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_100px_auto]">
                      <Field label={`Pflanzenname ${index + 1}`}>
                        <Input value={plant.name} onChange={(event) => updatePlant(editor.id, index, { name: event.target.value, emoji: plant.emoji === "🌱" ? suggestPlantEmoji(event.target.value) : plant.emoji })} maxLength={100} required />
                      </Field>
                      <Field label="Emoji">
                        <Input value={plant.emoji} onChange={(event) => updatePlant(editor.id, index, { emoji: event.target.value })} maxLength={8} required />
                      </Field>
                      <Button variant="secondary" onClick={() => removePlant(editor.id, index)} aria-label={`${plant.name} entfernen`}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>
                    </div>
                  ))}
                  <Button variant="secondary" onClick={() => addPlant(editor.id)}><Plus className="h-4 w-4" aria-hidden="true" /> Pflanze hinzufügen</Button>
                </div>
              )}
            </Panel>
          )}

          {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}
          {collisions.length > 0 && (
            <div role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">
              Ausgewählte Elemente überlappen sich: {collisions.map((collision) => {
                const a = plan.elements.find((element) => element.id === collision.aId)?.name ?? collision.aId;
                const b = plan.elements.find((element) => element.id === collision.bId)?.name ?? collision.bId;
                return `${a} ↔ ${b}`;
              }).join(", ")}
            </div>
          )}
          {planRowsError && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{planRowsError}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-line bg-white p-4">
            <p className="text-sm text-muted">{selected.size} von {plan.elements.length} Elementen ausgewählt. Es wird nichts gelöscht oder überschrieben.</p>
            <Button onClick={() => void importPlan()} disabled={importing || selected.size === 0 || collisions.length > 0 || Boolean(planRowsError)}>
              {importing ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {importing ? "Import läuft …" : "Ausgewählte Elemente importieren"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
