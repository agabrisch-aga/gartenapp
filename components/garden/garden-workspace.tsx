"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Camera, Move, Pencil, Plus, Route, Search, X } from "lucide-react";
import { useState } from "react";
import { BedForm } from "@/components/garden/bed-form";
import { BedPlan } from "@/components/garden/bed-plan";
import { GardenSettings } from "@/components/garden/garden-settings";
import { PathForm } from "@/components/garden/path-form";
import { PlantForm } from "@/components/garden/plant-form";
import { SiteRecommendations } from "@/components/garden/site-recommendations";
import { PlantPhoto } from "@/components/garden/plant-photo";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { useAuth } from "@/components/providers/auth-provider";
import type { BedLayout } from "@/lib/bed-layout";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { filterPlants, getLatestPhotoByPlant } from "@/lib/garden-view";
import { formatGridLength, getGardenPlanLists } from "@/lib/garden-plan-layout";
import { getPlantEmoji } from "@/lib/plant-emoji";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";
import type { BedWithPlants, GardenPath, PhotoWithPlant, PlantWithBed } from "@/types";

type LocalForm = {
  type: "bed" | "plant" | "path";
  id?: string;
  bedId?: string;
};

export function GardenWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { garden: authGarden } = useAuth();
  const beds = useResource<BedWithPlants[]>("/api/beds");
  const paths = useResource<GardenPath[]>("/api/paths");
  const plants = useResource<PlantWithBed[]>("/api/plants");
  const photos = useResource<PhotoWithPlant[]>("/api/photos");
  const [localForm, setLocalForm] = useState<LocalForm | null>(null);
  const [arranging, setArranging] = useState(false);
  const [layoutSavingId, setLayoutSavingId] = useState<string | null>(null);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const view = searchParams.get("ansicht") === "pflanzen" ? "pflanzen" : "plan";
  const selectedBedId = searchParams.get("beet");
  const selectedPathId = searchParams.get("weg");
  const selectedPlantId = searchParams.get("pflanze");
  const query = searchParams.get("suche") ?? "";
  const bedFilter = searchParams.get("beetfilter") ?? "";
  const newEntry = searchParams.get("neu");
  const loading = (beds.loading && beds.data === null)
    || (paths.loading && paths.data === null)
    || (plants.loading && plants.data === null)
    || (photos.loading && photos.data === null);
  const error = beds.error ?? paths.error ?? plants.error ?? photos.error;
  const planLists = getGardenPlanLists(beds.data ?? [], paths.data ?? [], authGarden?.gridRows);
  const bedList = planLists.beds;
  const pathList = planLists.paths;
  const plantList = plants.data ?? [];
  const latestPhotos = getLatestPhotoByPlant(photos.data ?? []);
  const selectedBed = bedList.find((bed) => bed.id === selectedBedId) ?? null;
  const selectedPath = pathList.find((path) => path.id === selectedPathId) ?? null;
  const selectedPathEntry = planLists.entries.find((entry) => entry.bed.elementType === "path" && entry.bed.source.id === selectedPathId);
  const selectedBedEntry = planLists.entries.find((entry) => entry.bed.elementType === "bed" && entry.bed.source.id === selectedBedId);
  const selectedPlant = plantList.find((plant) => plant.id === selectedPlantId) ?? null;
  const invalidBed = Boolean(selectedBedId && !loading && !selectedBed);
  const invalidPath = Boolean(selectedPathId && !loading && !selectedPath);
  const invalidPlant = Boolean(selectedPlantId && !loading && !selectedPlant);
  const queryForm: LocalForm | null = newEntry === "beet"
    ? { type: "bed" }
    : newEntry === "weg"
      ? { type: "path" }
      : newEntry === "pflanze"
        ? { type: "plant", bedId: selectedBed?.id ?? undefined }
        : null;
  const activeForm = localForm ?? queryForm;
  const editingBed = activeForm?.type === "bed" && activeForm.id
    ? bedList.find((bed) => bed.id === activeForm.id) ?? null
    : null;
  const editingPath = activeForm?.type === "path" && activeForm.id
    ? pathList.find((path) => path.id === activeForm.id) ?? null
    : null;
  const editingPlant = activeForm?.type === "plant" && activeForm.id
    ? plantList.find((plant) => plant.id === activeForm.id) ?? null
    : null;
  const filteredPlants = filterPlants(plantList, query, bedFilter);

  function updateQuery(updates: Record<string, string | null>, replace = false) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    const target = params.size > 0 ? `${pathname}?${params.toString()}` : pathname;
    if (replace) {
      router.replace(target, { scroll: false });
    } else {
      router.push(target, { scroll: false });
    }
  }

  function closeForm() {
    setLocalForm(null);
    if (newEntry) {
      updateQuery({ neu: null }, true);
    }
  }

  async function reloadAll() {
    await Promise.all([beds.reload(), paths.reload(), plants.reload(), photos.reload()]);
  }

  async function saveBedLayout(bedId: string, layout: BedLayout) {
    setLayoutSavingId(bedId);
    setLayoutError(null);
    try {
      await apiRequest("/api/beds", "PUT", { id: bedId, ...layout });
      await Promise.all([beds.reload(), paths.reload()]);
    } catch (caught) {
      setLayoutError(caught instanceof Error ? caught.message : "Die Beetanordnung konnte nicht gespeichert werden.");
      await Promise.all([beds.reload(), paths.reload()]);
    } finally {
      setLayoutSavingId(null);
    }
  }

  async function savePathLayout(pathId: string, layout: BedLayout) {
    setLayoutSavingId(pathId);
    setLayoutError(null);
    try {
      await apiRequest("/api/paths", "PUT", { id: pathId, ...layout });
      await Promise.all([beds.reload(), paths.reload()]);
    } catch (caught) {
      setLayoutError(caught instanceof Error ? caught.message : "Der Weg konnte nicht gespeichert werden.");
      await Promise.all([beds.reload(), paths.reload()]);
    } finally {
      setLayoutSavingId(null);
    }
  }

  function openBed(bed?: BedWithPlants) {
    setLocalForm({ type: "bed", id: bed?.id });
  }

  function openPath(path?: GardenPath) {
    setLocalForm({ type: "path", id: path?.id });
  }

  function openPlant(plant?: PlantWithBed, bedId?: string) {
    setLocalForm({ type: "plant", id: plant?.id, bedId: bedId ?? plant?.bedId });
  }

  if (loading) {
    return (
      <div className="space-y-6" role="status">
        <div className="h-24 animate-pulse rounded-[10px] bg-white" />
        <div className="h-96 animate-pulse rounded-[10px] border border-line bg-white" />
        <p className="text-sm text-muted">Gartenplan wird geladen …</p>
      </div>
    );
  }

  if (error) {
    return <p role="alert" className="rounded-[10px] border border-terracotta/30 bg-terracotta-light p-4 text-sm text-terracotta-dark">{error}</p>;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">Anbauen & Pflegen</p>
          <h1 className="mt-2 break-words font-serif text-4xl font-semibold leading-10 text-forest sm:text-5xl sm:leading-[56px]">Beete & Pflanzen</h1>
          <p className="mt-2 max-w-2xl text-muted">Dein Gartenplan und alle Pflanzen an einem Ort.</p>
        </div>
        <Button onClick={() => openPlant()} disabled={bedList.length === 0}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Pflanze hinzufügen
        </Button>
      </header>

      <nav className="flex gap-6 border-b border-line" aria-label="Beete und Pflanzen Ansicht">
        <Link
          href="/beete?ansicht=plan"
          aria-current={view === "plan" ? "page" : undefined}
          className={cn("inline-flex min-h-12 items-center border-b-2 px-1 text-sm font-semibold", view === "plan" ? "border-terracotta text-forest" : "border-transparent text-muted hover:text-forest")}
        >
          Gartenplan
        </Link>
        <Link
          href="/beete?ansicht=pflanzen"
          aria-current={view === "pflanzen" ? "page" : undefined}
          className={cn("inline-flex min-h-12 items-center border-b-2 px-1 text-sm font-semibold", view === "pflanzen" ? "border-terracotta text-forest" : "border-transparent text-muted hover:text-forest")}
        >
          Pflanzen
        </Link>
      </nav>

      {invalidBed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-terracotta/30 bg-terracotta-light p-4 text-sm text-terracotta-dark">
          <p>Das ausgewählte Beet wurde nicht gefunden. Die Übersicht bleibt geöffnet.</p>
          <Link href="/beete?ansicht=plan" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Auswahl aufheben</Link>
        </div>
      )}
      {invalidPath && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-terracotta/30 bg-terracotta-light p-4 text-sm text-terracotta-dark">
          <p>Der ausgewählte Weg wurde nicht gefunden. Die Übersicht bleibt geöffnet.</p>
          <Link href="/beete?ansicht=plan" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Auswahl aufheben</Link>
        </div>
      )}
      {invalidPlant && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-terracotta/30 bg-terracotta-light p-4 text-sm text-terracotta-dark">
          <p>Die ausgewählte Pflanze wurde nicht gefunden.</p>
          <Link href="/beete?ansicht=pflanzen" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Auswahl aufheben</Link>
        </div>
      )}

      {view === "plan" && <GardenSettings />}

      {view === "plan" ? (
        bedList.length === 0 && pathList.length === 0 ? (
          <Panel className="py-10 text-center">
            <h2 className="font-serif text-3xl font-semibold text-forest">Dein erstes Beet</h2>
            <p className="mx-auto mt-3 max-w-md text-muted">Lege ein Beet an oder importiere einen vorhandenen Gartenplan.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => openBed()}><Plus className="h-4 w-4" aria-hidden="true" /> Beet anlegen</Button>
              <Button variant="secondary" onClick={() => openPath()}><Route className="h-4 w-4" aria-hidden="true" /> Weg anlegen</Button>
              <Button variant="secondary" onClick={() => router.push("/beete/foto")}><Camera className="h-4 w-4" aria-hidden="true" /> Plan aus Foto</Button>
              <Link href="/import" className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-semibold text-forest hover:underline">Plan importieren <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </Panel>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">{arranging ? "Fläche ziehen = verschieben · Ecke ziehen = skalieren · Drehgriff = 90°-Schritte" : "Wähle ein Beet oder einen Weg für Details."}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={arranging ? "primary" : "secondary"}
                  onClick={() => { setArranging((current) => !current); setLayoutError(null); }}
                  disabled={Boolean(layoutSavingId)}
                  aria-pressed={arranging}
                >
                  <Move className="h-4 w-4" aria-hidden="true" /> {arranging ? "Fertig" : "Beete anordnen"}
                </Button>
                <Button variant="secondary" onClick={() => openBed()}><Plus className="h-4 w-4" aria-hidden="true" /> Beet anlegen</Button>
                <Button variant="secondary" onClick={() => openPath()}><Route className="h-4 w-4" aria-hidden="true" /> Weg anlegen</Button>
                <Button variant="secondary" onClick={() => router.push("/beete/foto")}><Camera className="h-4 w-4" aria-hidden="true" /> Plan aus Foto</Button>
              </div>
            </div>
            {layoutError && <p role="alert" className="rounded-[10px] border border-terracotta/30 bg-terracotta-light p-3 text-sm text-terracotta-dark">{layoutError}</p>}
            {layoutSavingId && <p role="status" className="text-sm text-muted">Beetanordnung wird gespeichert …</p>}
            <div className="grid items-start gap-6 min-[960px]:grid-cols-[minmax(0,1fr)_340px]">
              <BedPlan
                beds={bedList}
                paths={pathList}
                selectedBedId={selectedBed?.id}
                selectedPathId={selectedPath?.id}
                onSelect={(bedId) => updateQuery({ ansicht: "plan", beet: bedId, weg: null, pflanze: null, neu: null })}
                onSelectPath={(pathId) => updateQuery({ ansicht: "plan", weg: pathId, beet: null, pflanze: null, neu: null })}
                compactList
                arranging={arranging}
                layoutSavingId={layoutSavingId}
                gridCellSizeCm={authGarden?.gridCellSizeCm}
                gridRows={authGarden?.gridRows}
                showFullGrid={authGarden?.isDerived}
                onLayoutChange={saveBedLayout}
                onPathLayoutChange={savePathLayout}
              />
              <aside className="rounded-[10px] border border-line bg-white p-5 min-[960px]:sticky min-[960px]:top-4" aria-label="Beetdetails">
                {selectedPath ? (
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Route className="h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-xs text-muted">Weg</p>
                          <h2 className="break-words font-serif text-2xl font-semibold text-forest">{selectedPath.name}</h2>
                        </div>
                      </div>
                      <Link href="/beete?ansicht=plan" aria-label="Wegauswahl schließen" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-paper hover:text-forest"><X className="h-4 w-4" aria-hidden="true" /></Link>
                    </div>
                    {selectedPathEntry && (
                      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                        <div><dt className="text-muted">Belag</dt><dd className="mt-1 font-medium">{selectedPath.surface}</dd></div>
                        <div><dt className="text-muted">Breite</dt><dd className="mt-1 font-medium">{formatGridLength(selectedPathEntry.layout.layoutWidth, authGarden?.gridCellSizeCm)}</dd></div>
                        <div><dt className="text-muted">Höhe</dt><dd className="mt-1 font-medium">{formatGridLength(selectedPathEntry.layout.layoutHeight, authGarden?.gridCellSizeCm)}</dd></div>
                      </dl>
                    )}
                    <div className="mt-5 border-t border-line pt-4">
                      <Button variant="secondary" onClick={() => openPath(selectedPath)}><Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten</Button>
                    </div>
                  </div>
                ) : selectedBed ? (
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="h-5 w-5 shrink-0 rounded-full border border-line" style={{ backgroundColor: selectedBed.color }} aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-xs text-muted">Beet {bedList.indexOf(selectedBed) + 1}</p>
                          <h2 className="break-words font-serif text-2xl font-semibold text-forest">{selectedBed.name}</h2>
                        </div>
                      </div>
                      <Link href="/beete?ansicht=plan" aria-label="Beetauswahl schließen" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-paper hover:text-forest"><X className="h-4 w-4" aria-hidden="true" /></Link>
                    </div>
                    <div className="mt-5 border-t border-line pt-4">
                      <h3 className="text-sm font-semibold text-forest">{selectedBed.plants.length} {selectedBed.plants.length === 1 ? "Pflanze" : "Pflanzen"}</h3>
                      {selectedBed.plants.length > 0 ? (
                        <ul className="mt-2 divide-y divide-line">
                          {selectedBed.plants.map((plant) => (
                            <li key={plant.id}>
                              <button type="button" onClick={() => updateQuery({ ansicht: "pflanzen", pflanze: plant.id, neu: null })} className="flex min-h-11 w-full items-center gap-2 py-2 text-left text-sm hover:text-terracotta">
                                <span aria-hidden="true">{getPlantEmoji(plant)}</span><span className="min-w-0 flex-1 break-words">{plant.name}</span><ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-muted">Noch keine Pflanzen in diesem Beet.</p>
                      )}
                    </div>
                    <SiteRecommendations
                      className="mt-5 border-t border-line pt-4"
                      bed={selectedBed}
                      layout={selectedBedEntry?.layout}
                      gridCellSizeCm={authGarden?.gridCellSizeCm}
                    />
                    <div className="mt-5 flex flex-col gap-2">
                      <Button variant="secondary" onClick={() => openBed(selectedBed)}><Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten</Button>
                      <Button onClick={() => openPlant(undefined, selectedBed.id)}><Plus className="h-4 w-4" aria-hidden="true" /> Pflanze hinzufügen</Button>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <p className="font-serif text-xl font-semibold text-forest">Element auswählen</p>
                    <p className="mt-2 text-sm leading-6 text-muted">Wähle ein Beet oder einen Weg im Plan oder in der kompakten Liste.</p>
                  </div>
                )}
              </aside>
            </div>
          </>
        )
      ) : (
        <section className="space-y-5" aria-label="Pflanzenansicht">
          <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_240px_auto]">
            <Field label="Pflanzen durchsuchen">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted" aria-hidden="true" />
                <Input type="search" value={query} onChange={(event) => updateQuery({ suche: event.target.value || null }, true)} placeholder="Name, Beet oder Begleitpflanze" className="pl-9" />
              </div>
            </Field>
            <Field label="Beetfilter">
              <Select value={bedFilter} onChange={(event) => updateQuery({ beetfilter: event.target.value || null }, true)}>
                <option value="">Alle Beete</option>
                {bedList.map((bed) => <option key={bed.id} value={bed.id}>{bed.name}</option>)}
              </Select>
            </Field>
            <Button onClick={() => openPlant()} disabled={bedList.length === 0}><Plus className="h-4 w-4" aria-hidden="true" /> Pflanze</Button>
          </div>

          {selectedPlant && (
            <article className="grid overflow-hidden rounded-[10px] border border-line bg-white sm:grid-cols-[240px_minmax(0,1fr)]">
              <PlantPhoto plant={selectedPlant} photo={latestPhotos.get(selectedPlant.id)} className="aspect-[4/3] sm:h-full" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">{selectedPlant.bed.name}</p>
                    <h2 className="mt-1 break-words font-serif text-3xl font-semibold text-forest">{selectedPlant.name}</h2>
                  </div>
                  <button type="button" onClick={() => updateQuery({ pflanze: null }, true)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:text-forest" aria-label="Pflanzendetails schließen"><X className="h-4 w-4" aria-hidden="true" /></button>
                </div>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-muted">Gepflanzt</dt><dd className="mt-1 font-medium">{formatDate(selectedPlant.planted)}</dd></div>
                  <div><dt className="text-muted">Status</dt><dd className="mt-1 font-medium">{selectedPlant.status}</dd></div>
                  <div><dt className="text-muted">Wasser</dt><dd className="mt-1 font-medium">{selectedPlant.waterNeeds}</dd></div>
                  <div><dt className="text-muted">Sonne</dt><dd className="mt-1 font-medium">{selectedPlant.sunNeed || "Keine Angabe"}</dd></div>
                  <div><dt className="text-muted">Abstand</dt><dd className="mt-1 font-medium">{selectedPlant.spacing || "Keine Angabe"}</dd></div>
                  <div><dt className="text-muted">Begleitpflanze</dt><dd className="mt-1 font-medium">{selectedPlant.companion || "Keine Angabe"}</dd></div>
                  {selectedPlant.harvestStart && <div><dt className="text-muted">Erntezeitraum</dt><dd className="mt-1 font-medium">{formatDate(selectedPlant.harvestStart)}{selectedPlant.harvestEnd ? ` – ${formatDate(selectedPlant.harvestEnd)}` : ""}</dd></div>}
                </dl>
                <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4">
                  <Button variant="secondary" onClick={() => openPlant(selectedPlant)}><Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten</Button>
                  <Link href="/tagebuch" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">Pflege notieren</Link>
                  <Link href="/ernte" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">Ernte erfassen</Link>
                  <Link href="/photos" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">Fotos verwalten</Link>
                </div>
              </div>
            </article>
          )}

          {plantList.length === 0 ? (
            <Panel className="py-10 text-center">
              <h2 className="font-serif text-2xl font-semibold text-forest">Noch keine Pflanzen</h2>
              <p className="mt-2 text-muted">Füge deinem ersten Beet eine Pflanze hinzu.</p>
              <Button className="mt-5" onClick={() => openPlant()} disabled={bedList.length === 0}>Erste Pflanze anlegen</Button>
            </Panel>
          ) : filteredPlants.length === 0 ? (
            <Panel className="py-10 text-center">
              <h2 className="font-serif text-2xl font-semibold text-forest">Keine Pflanzen gefunden</h2>
              <p className="mt-2 text-muted">Passe Suche oder Beetfilter an.</p>
              <Button className="mt-5" variant="secondary" onClick={() => updateQuery({ suche: null, beetfilter: null }, true)}>Filter zurücksetzen</Button>
            </Panel>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredPlants.map((plant) => (
                <article key={plant.id} className="min-w-0 overflow-hidden rounded-[10px] border border-line bg-white">
                  <Link href={`/beete?ansicht=pflanzen&pflanze=${encodeURIComponent(plant.id)}${query ? `&suche=${encodeURIComponent(query)}` : ""}${bedFilter ? `&beetfilter=${encodeURIComponent(bedFilter)}` : ""}`} className="group block">
                    <PlantPhoto plant={plant} photo={latestPhotos.get(plant.id)} className="aspect-[4/3]" imageClassName="transition-transform group-hover:scale-[1.02]" />
                    <div className="px-4 pt-4">
                      <h2 className="break-words font-serif text-[22px] font-semibold leading-7 text-forest">{plant.name}</h2>
                      <p className="mt-1 text-sm text-muted">{plant.bed.name}</p>
                      <p className="mt-2 text-sm text-muted">{plant.sunNeed ? `Sonne: ${plant.sunNeed}` : `Wasser: ${plant.waterNeeds}`}</p>
                    </div>
                  </Link>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="rounded-full bg-sage-light px-3 py-1 text-xs font-medium text-forest">{plant.status}</span>
                    <Button variant="secondary" className="min-h-11 px-3" onClick={() => openPlant(plant)} aria-label={`${plant.name} bearbeiten`}><Pencil className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Bearbeiten</span></Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeForm?.type === "bed" && (
        <BedForm
          key={editingBed?.id ?? "new-bed"}
          bed={editingBed}
          beds={bedList}
          paths={pathList}
          gridCellSizeCm={authGarden?.gridCellSizeCm}
          gridRows={authGarden?.gridRows}
          onClose={closeForm}
          onSaved={reloadAll}
        />
      )}
      {activeForm?.type === "path" && (
        <PathForm
          key={editingPath?.id ?? "new-path"}
          path={editingPath}
          beds={bedList}
          paths={pathList}
          gridCellSizeCm={authGarden?.gridCellSizeCm}
          gridRows={authGarden?.gridRows}
          onClose={closeForm}
          onSaved={reloadAll}
        />
      )}
      {activeForm?.type === "plant" && (
        <PlantForm
          key={editingPlant?.id ?? `new-plant-${activeForm.bedId ?? "none"}`}
          beds={bedList}
          paths={pathList}
          gridCellSizeCm={authGarden?.gridCellSizeCm}
          gridRows={authGarden?.gridRows}
          plant={editingPlant}
          initialBedId={activeForm.bedId}
          onClose={closeForm}
          onSaved={reloadAll}
        />
      )}
    </div>
  );
}
