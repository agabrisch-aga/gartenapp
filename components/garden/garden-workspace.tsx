"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Boxes, Camera, Copy, Pencil, Plus, Redo2, Route, Search, Undo2, WandSparkles, X } from "lucide-react";
import { useReducer, useRef, useState } from "react";
import { BedForm } from "@/components/garden/bed-form";
import { BedPlan } from "@/components/garden/bed-plan";
import { GardenObjectForm } from "@/components/garden/garden-object-form";
import { GardenSettings } from "@/components/garden/garden-settings";
import { PathForm } from "@/components/garden/path-form";
import { PlantForm } from "@/components/garden/plant-form";
import { SiteRecommendations } from "@/components/garden/site-recommendations";
import { PlantPhoto } from "@/components/garden/plant-photo";
import { QuickCreateDialog } from "@/components/garden/quick-create-dialog";
import { SeasonTimeline } from "@/components/garden/season-timeline";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { useAuth } from "@/components/providers/auth-provider";
import { layoutsEqual, type BedLayout } from "@/lib/bed-layout";
import { apiRequest } from "@/lib/client-api";
import { formatDate, today } from "@/lib/dates";
import {
  DEFAULT_SEASON_FILTER,
  clampDateToRange,
  filterPlantsForDate,
  getSeasonRange,
  isPlantInBedOnDate,
  shiftDateToYear,
  type SeasonFilter,
} from "@/lib/garden-seasons";
import { filterPlants, getLatestPhotoByPlant } from "@/lib/garden-view";
import { getGardenObjectIcon, getGardenObjectLabel, type GardenObjectType } from "@/lib/garden-objects";
import { formatGridLength, getGardenPlanLists } from "@/lib/garden-plan-layout";
import {
  createArrangementSuggestion,
  haveLayoutAssignmentsChanged,
  type EditorLayoutEntry,
  type GardenElementType,
  type GardenLayoutAssignment,
} from "@/lib/garden-plan-editor";
import {
  createElementHistoryCommand,
  createLayoutHistoryCommand,
  gardenPlanHistoryReducer,
  initialGardenPlanHistory,
  type GardenFormSaveResult,
} from "@/lib/garden-plan-history";
import { getPlantEmoji } from "@/lib/plant-emoji";
import { getPlantLocationLabel, PLANT_LOCATION_LABELS, PLANT_LOCATION_TYPES } from "@/lib/plant-locations";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";
import type { BedWithPlants, GardenPath, PhotoWithPlant, PlantWithBed } from "@/types";
import type { GardenElementRestore } from "@/lib/validations";

type LocalForm = {
  type: "bed" | "plant" | "path" | "object";
  id?: string;
  bedId?: string;
  objectType?: GardenObjectType;
  initialLayout?: BedLayout;
};

type SeasonState = {
  year: number;
  date: string;
  filter: SeasonFilter;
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
  const [quickCreateLayout, setQuickCreateLayout] = useState<BedLayout | null>(null);
  const [layoutSuggestion, setLayoutSuggestion] = useState<GardenLayoutAssignment[] | null>(null);
  const [layoutSavingId, setLayoutSavingId] = useState<string | null>(null);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [history, dispatchHistory] = useReducer(gardenPlanHistoryReducer, initialGardenPlanHistory);
  const detailsRef = useRef<HTMLElement>(null);
  const [season, setSeason] = useState<SeasonState>(() => {
    const date = today();
    return { year: Number(date.slice(0, 4)), date, filter: DEFAULT_SEASON_FILTER };
  });
  const view = searchParams.get("ansicht") === "pflanzen" ? "pflanzen" : "plan";
  const selectedBedId = searchParams.get("beet");
  const selectedPathId = searchParams.get("weg");
  const selectedObjectId = searchParams.get("objekt");
  const selectedPlantId = searchParams.get("pflanze");
  const query = searchParams.get("suche") ?? "";
  const bedFilter = searchParams.get("beetfilter") ?? "";
  const newEntry = searchParams.get("neu");
  const loading = (beds.loading && beds.data === null)
    || (paths.loading && paths.data === null)
    || (plants.loading && plants.data === null)
    || (photos.loading && photos.data === null);
  const error = beds.error ?? paths.error ?? plants.error ?? photos.error;
  const planLists = getGardenPlanLists(beds.data ?? [], paths.data ?? [], authGarden?.gridRows, authGarden?.gridColumns);
  const bedList = planLists.beds;
  const pathList = planLists.paths;
  const objectList = planLists.objects;
  const elementList = planLists.elements;
  const plantList = plants.data ?? [];
  const latestPhotos = getLatestPhotoByPlant(photos.data ?? []);
  const selectedBed = bedList.find((bed) => bed.id === selectedBedId) ?? null;
  const selectedPath = pathList.find((path) => path.id === selectedPathId) ?? null;
  const selectedObject = objectList.find((object) => object.id === selectedObjectId) ?? null;
  const selectedPathEntry = planLists.entries.find((entry) => entry.bed.elementType === "path" && entry.bed.source.id === selectedPathId);
  const selectedObjectEntry = planLists.entries.find((entry) => entry.bed.elementType === "object" && entry.bed.source.id === selectedObjectId);
  const selectedContainerName = selectedObject?.containerBedId
    ? bedList.find((bed) => bed.id === selectedObject.containerBedId)?.name ?? null
    : selectedObject?.containerObjectId
      ? objectList.find((object) => object.id === selectedObject.containerObjectId)?.name ?? null
      : null;
  const selectedBedEntry = planLists.entries.find((entry) => entry.bed.elementType === "bed" && entry.bed.source.id === selectedBedId);
  const selectedBedPlants = selectedBed ? filterPlantsForDate(selectedBed.plants, season.date) : [];
  const planBedList = bedList.map((bed) => ({ ...bed, plants: filterPlantsForDate(bed.plants, season.date) }));
  const currentYear = Number(today().slice(0, 4));
  const seasonYears = Array.from(new Set([
    season.year,
    ...Array.from({ length: 11 }, (_, index) => currentYear - 5 + index),
    ...plantList.flatMap((plant) => [Number(plant.planted.slice(0, 4)), Number(plant.bedUntil?.slice(0, 4))]),
  ])).filter((year) => Number.isInteger(year) && year >= 1000 && year <= 9999).sort((a, b) => b - a);
  const selectedPlant = plantList.find((plant) => plant.id === selectedPlantId) ?? null;
  const invalidBed = Boolean(selectedBedId && !loading && !selectedBed);
  const invalidPath = Boolean(selectedPathId && !loading && !selectedPath);
  const invalidObject = Boolean(selectedObjectId && !loading && !selectedObject);
  const invalidPlant = Boolean(selectedPlantId && !loading && !selectedPlant);
  const queryForm: LocalForm | null = newEntry === "beet"
    ? { type: "bed" }
    : newEntry === "weg"
      ? { type: "path" }
      : newEntry === "objekt"
        ? { type: "object" }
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
  const editingObject = activeForm?.type === "object" && activeForm.id
    ? objectList.find((object) => object.id === activeForm.id) ?? null
    : null;
  const editingPlant = activeForm?.type === "plant" && activeForm.id
    ? plantList.find((plant) => plant.id === activeForm.id) ?? null
    : null;
  const filteredPlants = filterPlants(plantList, query, bedFilter);

  function changeSeasonFilter(filter: SeasonFilter) {
    setSeason((current) => {
      const range = getSeasonRange(current.year, filter);
      const date = current.date >= range.start && current.date <= range.end ? current.date : range.start;
      return { ...current, filter, date };
    });
  }

  function changeSeasonYear(year: number) {
    setSeason((current) => {
      const range = getSeasonRange(year, current.filter);
      return { ...current, year, date: clampDateToRange(shiftDateToYear(current.date, year), range) };
    });
  }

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

  function selectPlanElement(updates: Record<string, string | null>) {
    updateQuery(updates);
    window.requestAnimationFrame(() => {
      if (!window.matchMedia("(max-width: 959px)").matches) {
        return;
      }
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      detailsRef.current?.scrollIntoView({ behavior, block: "start" });
    });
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

  function getLayoutAssignments(): GardenLayoutAssignment[] {
    return planLists.entries.map((entry) => ({
      elementType: entry.bed.elementType,
      id: entry.bed.source.id,
      layout: entry.layout,
    }));
  }

  async function saveLayout(elementType: GardenElementType, elementId: string, layout: BedLayout) {
    const current = planLists.entries.find((entry) => entry.bed.elementType === elementType && entry.bed.source.id === elementId);
    if (!current || layoutsEqual(current.layout, layout)) {
      return;
    }
    const before = getLayoutAssignments();
    const after = before.map((assignment) => assignment.elementType === elementType && assignment.id === elementId
      ? { ...assignment, layout }
      : assignment);
    setLayoutSavingId(elementId);
    setLayoutError(null);
    setLayoutSuggestion(null);
    try {
      await apiRequest("/api/garden-plan/layout", "PUT", { layouts: after });
      await Promise.all([beds.reload(), paths.reload()]);
      dispatchHistory({
        type: "record",
        command: createLayoutHistoryCommand(
          elementType === "bed" ? "Beet angeordnet" : elementType === "path" ? "Weg angeordnet" : "Objekt angeordnet",
          before,
          after,
        ),
      });
    } catch (caught) {
      setLayoutError(caught instanceof Error ? caught.message : "Die Anordnung konnte nicht gespeichert werden.");
      await Promise.all([beds.reload(), paths.reload()]);
    } finally {
      setLayoutSavingId(null);
    }
  }

  async function saveBedLayout(bedId: string, layout: BedLayout) {
    await saveLayout("bed", bedId, layout);
  }

  async function savePathLayout(pathId: string, layout: BedLayout) {
    await saveLayout("path", pathId, layout);
  }

  async function saveObjectLayout(objectId: string, layout: BedLayout) {
    await saveLayout("object", objectId, layout);
  }

  async function runHistory(direction: "undo" | "redo") {
    const command = direction === "undo"
      ? history.commands[history.index - 1]
      : history.commands[history.index];
    if (!command || historyBusy || layoutSavingId) {
      return;
    }
    setHistoryBusy(true);
    setLayoutError(null);
    setLayoutSuggestion(null);
    try {
      await (direction === "undo" ? command.undo() : command.redo());
      await reloadAll();
      dispatchHistory({ type: direction });
      if (command.elementId && direction === "undo" && (selectedBedId === command.elementId || selectedPathId === command.elementId || selectedObjectId === command.elementId)) {
        updateQuery({ beet: null, weg: null, objekt: null, pflanze: null }, true);
      }
    } catch (caught) {
      setLayoutError(caught instanceof Error ? caught.message : "Der Verlaufsschritt konnte nicht angewendet werden.");
      await reloadAll();
    } finally {
      setHistoryBusy(false);
    }
  }

  async function duplicateElement(elementType: GardenElementType, elementId: string) {
    if (historyBusy || layoutSavingId) {
      return;
    }
    setLayoutSuggestion(null);
    setLayoutSavingId(elementId);
    setLayoutError(null);
    try {
      const result = await apiRequest("/api/garden-plan/duplicate", "POST", { elementType, id: elementId }) as GardenElementRestore;
      await reloadAll();
      dispatchHistory({
        type: "record",
        command: createElementHistoryCommand("Element dupliziert", result),
      });
      if (result.elementType === "bed") {
        updateQuery({ ansicht: "plan", beet: result.element.id, weg: null, objekt: null, pflanze: null, neu: null });
      } else if (result.elementType === "path") {
        updateQuery({ ansicht: "plan", weg: result.element.id, beet: null, objekt: null, pflanze: null, neu: null });
      } else {
        updateQuery({ ansicht: "plan", objekt: result.element.id, beet: null, weg: null, pflanze: null, neu: null });
      }
    } catch (caught) {
      setLayoutError(caught instanceof Error ? caught.message : "Das Element konnte nicht dupliziert werden.");
    } finally {
      setLayoutSavingId(null);
    }
  }

  async function handleFormSaved(result: GardenFormSaveResult) {
    setLayoutSuggestion(null);
    if (result.action === "create" && result.snapshot) {
      await reloadAll();
      dispatchHistory({
        type: "record",
        command: createElementHistoryCommand("Element angelegt", result.snapshot),
      });
      return;
    }
    dispatchHistory({ type: "clear" });
    await reloadAll();
  }

  async function handlePlantSaved() {
    setLayoutSuggestion(null);
    dispatchHistory({ type: "clear" });
    await reloadAll();
  }

  function suggestArrangement() {
    const entries: EditorLayoutEntry[] = planLists.entries.map((entry) => ({
      ...entry.bed,
      key: `${entry.bed.elementType}:${entry.bed.source.id}`,
      elementType: entry.bed.elementType,
      id: entry.bed.source.id,
      name: entry.bed.source.name,
      createdAt: entry.bed.source.createdAt,
      layout: entry.layout,
    }));
    try {
      const suggestion = createArrangementSuggestion(entries, authGarden?.gridRows, authGarden?.gridColumns);
      if (!haveLayoutAssignmentsChanged(getLayoutAssignments(), suggestion)) {
        setLayoutError("Der Gartenplan ist bereits kompakt angeordnet.");
        setLayoutSuggestion(null);
        return;
      }
      setLayoutError(null);
      setLayoutSuggestion(suggestion);
    } catch (caught) {
      setLayoutError(caught instanceof Error ? caught.message : "Es konnte kein Anordnungsvorschlag erstellt werden.");
    }
  }

  async function applyArrangementSuggestion() {
    if (!layoutSuggestion) {
      return;
    }
    const before = getLayoutAssignments();
    setLayoutSavingId("arrangement");
    setLayoutError(null);
    try {
      await apiRequest("/api/garden-plan/layout", "PUT", { layouts: layoutSuggestion });
      await Promise.all([beds.reload(), paths.reload()]);
      dispatchHistory({
        type: "record",
        command: createLayoutHistoryCommand("Automatische Anordnung", before, layoutSuggestion),
      });
      setLayoutSuggestion(null);
    } catch (caught) {
      setLayoutError(caught instanceof Error ? caught.message : "Der Anordnungsvorschlag konnte nicht gespeichert werden.");
      await Promise.all([beds.reload(), paths.reload()]);
    } finally {
      setLayoutSavingId(null);
    }
  }

  function openBed(bed?: BedWithPlants, initialLayout?: BedLayout) {
    if (historyBusy || layoutSavingId) {
      return;
    }
    setLayoutSuggestion(null);
    setLocalForm({ type: "bed", id: bed?.id, initialLayout });
  }

  function openPath(path?: GardenPath, initialLayout?: BedLayout) {
    if (historyBusy || layoutSavingId) {
      return;
    }
    setLayoutSuggestion(null);
    setLocalForm({ type: "path", id: path?.id, initialLayout });
  }

  function openObject(object?: GardenPath, initialLayout?: BedLayout, objectType?: GardenObjectType) {
    if (historyBusy || layoutSavingId) {
      return;
    }
    setLayoutSuggestion(null);
    setLocalForm({ type: "object", id: object?.id, initialLayout, objectType });
  }

  function openPlant(plant?: PlantWithBed, bedId?: string) {
    if (historyBusy || layoutSavingId) {
      return;
    }
    setLayoutSuggestion(null);
    setLocalForm({ type: "plant", id: plant?.id, bedId: bedId ?? plant?.bedId ?? undefined });
  }

  function handleGardenSettingsSaved() {
    dispatchHistory({ type: "clear" });
    setLayoutSuggestion(null);
    setLayoutError(null);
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
        <Button onClick={() => openPlant()}>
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
      {invalidObject && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-terracotta/30 bg-terracotta-light p-4 text-sm text-terracotta-dark">
          <p>Das ausgewählte Objekt wurde nicht gefunden. Die Übersicht bleibt geöffnet.</p>
          <Link href="/beete?ansicht=plan" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Auswahl aufheben</Link>
        </div>
      )}
      {invalidPlant && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-terracotta/30 bg-terracotta-light p-4 text-sm text-terracotta-dark">
          <p>Die ausgewählte Pflanze wurde nicht gefunden.</p>
          <Link href="/beete?ansicht=pflanzen" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Auswahl aufheben</Link>
        </div>
      )}

      {view === "plan" && <GardenSettings onSaved={handleGardenSettingsSaved} />}

      {view === "plan" ? (
        bedList.length === 0 && pathList.length === 0 && objectList.length === 0 ? (
          <div className="space-y-5">
            {history.commands.length > 0 && (
              <div className="flex flex-wrap gap-2" aria-label="Gartenplan-Verlauf">
                <Button
                  variant="secondary"
                  onClick={() => void runHistory("undo")}
                  disabled={history.index === 0 || historyBusy || Boolean(layoutSavingId)}
                  title={history.index > 0 ? history.commands[history.index - 1]?.label : "Nichts rückgängig zu machen"}
                >
                  <Undo2 className="h-4 w-4" aria-hidden="true" /> Rückgängig
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void runHistory("redo")}
                  disabled={history.index >= history.commands.length || historyBusy || Boolean(layoutSavingId)}
                  title={history.index < history.commands.length ? history.commands[history.index]?.label : "Nichts wiederholen"}
                >
                  <Redo2 className="h-4 w-4" aria-hidden="true" /> Wiederholen
                </Button>
              </div>
            )}
            {layoutError && <p role="alert" className="rounded-[10px] border border-terracotta/30 bg-terracotta-light p-3 text-sm text-terracotta-dark">{layoutError}</p>}
            {(layoutSavingId || historyBusy) && <p role="status" className="text-sm text-muted">{historyBusy ? "Verlaufsschritt wird angewendet …" : "Gartenplan wird gespeichert …"}</p>}
            <Panel className="py-10 text-center">
              <h2 className="font-serif text-3xl font-semibold text-forest">Dein Gartenplan</h2>
              <p className="mx-auto mt-3 max-w-md text-muted">Lege Beete, Wege oder weitere Objekte an, ziehe eine Fläche im Raster auf oder importiere einen vorhandenen Gartenplan.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button onClick={() => openBed()}><Plus className="h-4 w-4" aria-hidden="true" /> Beet anlegen</Button>
                <Button variant="secondary" onClick={() => openPath()}><Route className="h-4 w-4" aria-hidden="true" /> Weg anlegen</Button>
                <Button variant="secondary" onClick={() => openObject()}><Boxes className="h-4 w-4" aria-hidden="true" /> Objekt anlegen</Button>
                <Button variant="secondary" onClick={() => router.push("/beete/foto")}><Camera className="h-4 w-4" aria-hidden="true" /> Plan aus Foto</Button>
                <Link href="/import" className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-semibold text-forest hover:underline">Plan importieren <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link>
              </div>
            </Panel>
            <BedPlan
              beds={[]}
              paths={[]}
              onSelect={() => undefined}
              gridCellSizeCm={authGarden?.gridCellSizeCm}
              gridRows={authGarden?.gridRows}
              gridColumns={authGarden?.gridColumns}
              showFullGrid={authGarden?.isDerived}
              interactionDisabled={historyBusy || Boolean(layoutSavingId)}
              layoutSavingId={layoutSavingId}
              onCreateArea={setQuickCreateLayout}
            />
          </div>
        ) : (
          <>
            <SeasonTimeline
              year={season.year}
              date={season.date}
              filter={season.filter}
              years={seasonYears}
              onYearChange={changeSeasonYear}
              onDateChange={(date) => setSeason((current) => ({ ...current, date }))}
              onFilterChange={changeSeasonFilter}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">Klicken für Details · Ziehen verändert direkt · Freie Fläche aufziehen legt neu an.</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => void runHistory("undo")}
                  disabled={history.index === 0 || historyBusy || Boolean(layoutSavingId)}
                  title={history.index > 0 ? history.commands[history.index - 1]?.label : "Nichts rückgängig zu machen"}
                >
                  <Undo2 className="h-4 w-4" aria-hidden="true" /> Rückgängig
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void runHistory("redo")}
                  disabled={history.index >= history.commands.length || historyBusy || Boolean(layoutSavingId)}
                  title={history.index < history.commands.length ? history.commands[history.index]?.label : "Nichts wiederholen"}
                >
                  <Redo2 className="h-4 w-4" aria-hidden="true" /> Wiederholen
                </Button>
                <Button variant="secondary" onClick={suggestArrangement} disabled={historyBusy || Boolean(layoutSavingId)}>
                  <WandSparkles className="h-4 w-4" aria-hidden="true" /> Anordnung vorschlagen
                </Button>
                <Button variant="secondary" onClick={() => openBed()}><Plus className="h-4 w-4" aria-hidden="true" /> Beet</Button>
                <Button variant="secondary" onClick={() => openPath()}><Route className="h-4 w-4" aria-hidden="true" /> Weg</Button>
                <Button variant="secondary" onClick={() => openObject()}><Boxes className="h-4 w-4" aria-hidden="true" /> Objekt</Button>
                <Button variant="secondary" onClick={() => router.push("/beete/foto")}><Camera className="h-4 w-4" aria-hidden="true" /> Foto</Button>
              </div>
            </div>
            {layoutSuggestion && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-forest/20 bg-sage-light p-4" role="status">
                <div>
                  <p className="font-semibold text-forest">Vorschau: kompakte Anordnung</p>
                  <p className="mt-1 text-sm text-muted">Die Größen und Drehungen bleiben erhalten. Prüfe die Vorschlag im Raster, bevor du ihn übernimmst.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => void applyArrangementSuggestion()} disabled={Boolean(layoutSavingId)}>Vorschlag übernehmen</Button>
                  <Button variant="secondary" onClick={() => setLayoutSuggestion(null)} disabled={Boolean(layoutSavingId)}>Verwerfen</Button>
                </div>
              </div>
            )}
            {layoutError && <p role="alert" className="rounded-[10px] border border-terracotta/30 bg-terracotta-light p-3 text-sm text-terracotta-dark">{layoutError}</p>}
            {(layoutSavingId || historyBusy) && <p role="status" className="text-sm text-muted">{historyBusy ? "Verlaufsschritt wird angewendet …" : "Gartenplan wird gespeichert …"}</p>}
            <div className="grid items-start gap-6 min-[960px]:grid-cols-[minmax(0,1fr)_340px]">
              <BedPlan
                beds={planBedList}
                paths={elementList}
                selectedBedId={selectedBed?.id}
                selectedPathId={selectedPath?.id}
                selectedObjectId={selectedObject?.id}
                onSelect={(bedId) => selectPlanElement({ ansicht: "plan", beet: bedId, weg: null, objekt: null, pflanze: null, neu: null })}
                onSelectPath={(pathId) => selectPlanElement({ ansicht: "plan", weg: pathId, beet: null, objekt: null, pflanze: null, neu: null })}
                onSelectObject={(objectId) => selectPlanElement({ ansicht: "plan", objekt: objectId, beet: null, weg: null, pflanze: null, neu: null })}
                compactList
                interactionDisabled={historyBusy || Boolean(layoutSuggestion)}
                layoutSavingId={layoutSavingId}
                gridCellSizeCm={authGarden?.gridCellSizeCm}
                gridRows={authGarden?.gridRows}
                gridColumns={authGarden?.gridColumns}
                showFullGrid={authGarden?.isDerived}
                layoutOverrides={layoutSuggestion ? Object.fromEntries(layoutSuggestion.map((assignment) => [`${assignment.elementType}:${assignment.id}`, assignment.layout])) : undefined}
                onLayoutChange={saveBedLayout}
                onPathLayoutChange={savePathLayout}
                onObjectLayoutChange={saveObjectLayout}
                onCreateArea={setQuickCreateLayout}
                onClearSelection={() => updateQuery({ beet: null, weg: null, objekt: null, pflanze: null }, true)}
              />
              <aside ref={detailsRef} className="scroll-mt-4 rounded-[10px] border border-line bg-white p-5 min-[960px]:sticky min-[960px]:top-4 min-[960px]:max-h-[calc(100vh-2rem)] min-[960px]:overflow-y-auto min-[960px]:overscroll-contain" aria-label="Beetdetails" aria-live="polite">
                {selectedObject ? (
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="text-2xl" aria-hidden="true">{getGardenObjectIcon(selectedObject.objectType)}</span>
                        <div className="min-w-0">
                          <p className="text-xs text-muted">{getGardenObjectLabel(selectedObject.objectType)}</p>
                          <h2 className="break-words font-serif text-2xl font-semibold text-forest">{selectedObject.name}</h2>
                        </div>
                      </div>
                      <Link href="/beete?ansicht=plan" aria-label="Objektauswahl schließen" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-paper hover:text-forest"><X className="h-4 w-4" aria-hidden="true" /></Link>
                    </div>
                    {selectedObjectEntry && (
                      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                        {selectedObject.volumeLiters !== null && <div><dt className="text-muted">Volumen</dt><dd className="mt-1 font-medium">{selectedObject.volumeLiters.toLocaleString("de-DE")} Liter</dd></div>}
                        <div><dt className="text-muted">Breite</dt><dd className="mt-1 font-medium">{formatGridLength(selectedObjectEntry.layout.layoutWidth, authGarden?.gridCellSizeCm)}</dd></div>
                        <div><dt className="text-muted">Höhe</dt><dd className="mt-1 font-medium">{formatGridLength(selectedObjectEntry.layout.layoutHeight, authGarden?.gridCellSizeCm)}</dd></div>
                        {selectedContainerName && <div className="col-span-2"><dt className="text-muted">Behälter</dt><dd className="mt-1 font-medium">{selectedContainerName}</dd></div>}
                      </dl>
                    )}
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                      <Button variant="secondary" onClick={() => openObject(selectedObject)}><Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten</Button>
                      <Button variant="secondary" onClick={() => void duplicateElement("object", selectedObject.id)} disabled={Boolean(layoutSavingId || historyBusy)}><Copy className="h-4 w-4" aria-hidden="true" /> Duplizieren</Button>
                    </div>
                  </div>
                ) : selectedPath ? (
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
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                      <Button variant="secondary" onClick={() => openPath(selectedPath)}><Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten</Button>
                      <Button variant="secondary" onClick={() => void duplicateElement("path", selectedPath.id)} disabled={Boolean(layoutSavingId || historyBusy)}><Copy className="h-4 w-4" aria-hidden="true" /> Duplizieren</Button>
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
                      <h3 className="text-sm font-semibold text-forest">{selectedBedPlants.length} von {selectedBed.plants.length} Pflanzen · {formatDate(season.date)}</h3>
                      {selectedBed.plants.length > 0 ? (
                        <>
                          <ul className="mt-2 divide-y divide-line">
                            {selectedBed.plants.map((plant) => {
                              const active = isPlantInBedOnDate(plant, season.date);
                              return (
                                <li key={plant.id}>
                                  <button type="button" onClick={() => updateQuery({ ansicht: "pflanzen", pflanze: plant.id, neu: null })} className={cn("flex min-h-11 w-full items-center gap-2 py-2 text-left text-sm hover:text-terracotta", !active && "opacity-60")}>
                                    <span aria-hidden="true">{getPlantEmoji(plant)}</span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block break-words">{plant.name}</span>
                                      <span className="mt-0.5 block text-xs text-muted">{formatDate(plant.planted)} – {plant.bedUntil ? formatDate(plant.bedUntil) : "offen"}</span>
                                    </span>
                                    <span className={cn("shrink-0 rounded-full px-2 py-1 text-[10px] font-medium", active ? "bg-sage-light text-forest" : "bg-paper text-muted")}>{active ? "aktiv" : "nicht aktiv"}</span>
                                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                          {selectedBedPlants.length === 0 && <p className="mt-2 text-sm text-muted">An diesem Datum ist keine Kultur in diesem Beet aktiv.</p>}
                        </>
                      ) : (
                        <p className="mt-2 text-sm text-muted">Noch keine Pflanzen in diesem Beet.</p>
                      )}
                    </div>
                    {selectedBed.plants.length === 0 && (
                      <SiteRecommendations
                        className="mt-5 border-t border-line pt-4"
                        bed={selectedBed}
                        layout={selectedBedEntry?.layout}
                        gridCellSizeCm={authGarden?.gridCellSizeCm}
                      />
                    )}
                    <div className="mt-5 flex flex-col gap-2">
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => openBed(selectedBed)}><Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten</Button>
                        <Button variant="secondary" onClick={() => void duplicateElement("bed", selectedBed.id)} disabled={Boolean(layoutSavingId || historyBusy)}><Copy className="h-4 w-4" aria-hidden="true" /> Duplizieren</Button>
                      </div>
                      <Button onClick={() => openPlant(undefined, selectedBed.id)}><Plus className="h-4 w-4" aria-hidden="true" /> Pflanze hinzufügen</Button>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <p className="font-serif text-xl font-semibold text-forest">Element auswählen</p>
                    <p className="mt-2 text-sm leading-6 text-muted">Wähle ein Beet, einen Weg oder ein Objekt im Plan oder in der kompakten Liste.</p>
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
                <Input type="search" value={query} onChange={(event) => updateQuery({ suche: event.target.value || null }, true)} placeholder="Name, Standort oder Begleitpflanze" className="pl-9" />
              </div>
            </Field>
            <Field label="Standortfilter">
              <Select value={bedFilter} onChange={(event) => updateQuery({ beetfilter: event.target.value || null }, true)}>
                <option value="">Alle Standorte</option>
                {bedList.map((bed) => <option key={bed.id} value={bed.id}>{bed.name}</option>)}
                {PLANT_LOCATION_TYPES.filter((locationType) => locationType !== "beet").map((locationType) => (
                  <option key={locationType} value={locationType}>{PLANT_LOCATION_LABELS[locationType]}</option>
                ))}
              </Select>
            </Field>
            <Button onClick={() => openPlant()}><Plus className="h-4 w-4" aria-hidden="true" /> Pflanze</Button>
          </div>

          {selectedPlant && (
            <article className="grid min-w-0 overflow-hidden rounded-[10px] border border-line bg-white sm:grid-cols-[240px_minmax(0,1fr)]">
              <PlantPhoto plant={selectedPlant} photo={latestPhotos.get(selectedPlant.id)} className="aspect-[4/3] w-full min-w-0 sm:aspect-auto sm:h-full sm:min-h-72" />
              <div className="min-w-0 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">{getPlantLocationLabel(selectedPlant)}</p>
                    <h2 className="mt-1 break-words font-serif text-3xl font-semibold text-forest">{selectedPlant.name}</h2>
                  </div>
                  <button type="button" onClick={() => updateQuery({ pflanze: null }, true)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:text-forest" aria-label="Pflanzendetails schließen"><X className="h-4 w-4" aria-hidden="true" /></button>
                </div>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  {selectedPlant.category && <div><dt className="text-muted">Kategorie</dt><dd className="mt-1 font-medium">{selectedPlant.category}</dd></div>}
                  {selectedPlant.variety && <div><dt className="text-muted">Sorte</dt><dd className="mt-1 font-medium">{selectedPlant.variety}</dd></div>}
                  <div><dt className="text-muted">Gepflanzt</dt><dd className="mt-1 font-medium">{formatDate(selectedPlant.planted)}</dd></div>
                  {selectedPlant.locationType === "beet" && <div><dt className="text-muted">Beet belegt bis</dt><dd className="mt-1 font-medium">{selectedPlant.bedUntil ? formatDate(selectedPlant.bedUntil) : "offen"}</dd></div>}
                  <div><dt className="text-muted">Status</dt><dd className="mt-1 font-medium">{selectedPlant.status}</dd></div>
                  <div><dt className="text-muted">Wasser</dt><dd className="mt-1 font-medium">{selectedPlant.waterNeeds}</dd></div>
                  <div><dt className="text-muted">Sonne</dt><dd className="mt-1 font-medium">{selectedPlant.sunNeed || "Keine Angabe"}</dd></div>
                  <div><dt className="text-muted">Höhe</dt><dd className="mt-1 font-medium">{selectedPlant.height || "Keine Angabe"}</dd></div>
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
              <p className="mt-2 text-muted">Lege deine erste Pflanze an – im Beet, Frühbeet, Topf oder in Anzucht.</p>
              <Button className="mt-5" onClick={() => openPlant()}>Erste Pflanze anlegen</Button>
            </Panel>
          ) : filteredPlants.length === 0 ? (
            <Panel className="py-10 text-center">
              <h2 className="font-serif text-2xl font-semibold text-forest">Keine Pflanzen gefunden</h2>
              <p className="mt-2 text-muted">Passe Suche oder Standortfilter an.</p>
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
                      <p className="mt-1 text-sm text-muted">{getPlantLocationLabel(plant)}</p>
                      {(plant.category || plant.variety) && <p className="mt-1 text-sm text-muted">{[plant.category, plant.variety ? `Sorte: ${plant.variety}` : null].filter(Boolean).join(" · ")}</p>}
                      <p className="mt-2 text-sm text-muted">{plant.sunNeed ? `Sonne: ${plant.sunNeed}` : `Wasser: ${plant.waterNeeds}`}</p>
                      {plant.height && <p className="mt-1 text-sm text-muted">Höhe: {plant.height}</p>}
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
          paths={elementList}
          gridCellSizeCm={authGarden?.gridCellSizeCm}
          gridRows={authGarden?.gridRows}
          gridColumns={authGarden?.gridColumns}
          initialLayout={activeForm.initialLayout}
          onClose={closeForm}
          onSaved={handleFormSaved}
        />
      )}
      {activeForm?.type === "path" && (
        <PathForm
          key={editingPath?.id ?? "new-path"}
          path={editingPath}
          beds={bedList}
          paths={elementList}
          gridCellSizeCm={authGarden?.gridCellSizeCm}
          gridRows={authGarden?.gridRows}
          gridColumns={authGarden?.gridColumns}
          initialLayout={activeForm.initialLayout}
          onClose={closeForm}
          onSaved={handleFormSaved}
        />
      )}
      {activeForm?.type === "object" && (
        <GardenObjectForm
          key={editingObject?.id ?? `new-object-${activeForm.objectType ?? "greenhouse"}`}
          object={editingObject}
          initialObjectType={activeForm.objectType}
          beds={bedList}
          paths={elementList}
          gridCellSizeCm={authGarden?.gridCellSizeCm}
          gridRows={authGarden?.gridRows}
          gridColumns={authGarden?.gridColumns}
          initialLayout={activeForm.initialLayout}
          onClose={closeForm}
          onSaved={handleFormSaved}
        />
      )}
      {activeForm?.type === "plant" && (
        <PlantForm
          key={editingPlant?.id ?? `new-plant-${activeForm.bedId ?? "none"}`}
          beds={bedList}
          paths={elementList}
          gridCellSizeCm={authGarden?.gridCellSizeCm}
          gridRows={authGarden?.gridRows}
          gridColumns={authGarden?.gridColumns}
          plant={editingPlant}
          initialBedId={activeForm.bedId}
          categories={plantList.flatMap((plant) => plant.category ? [plant.category] : [])}
          onClose={closeForm}
          onSaved={handlePlantSaved}
        />
      )}
      <QuickCreateDialog
        layout={quickCreateLayout}
        gridCellSizeCm={authGarden?.gridCellSizeCm}
        onClose={() => setQuickCreateLayout(null)}
        onSelect={(elementType, layout) => {
          setQuickCreateLayout(null);
          if (elementType === "bed") {
            openBed(undefined, layout);
          } else if (elementType === "path") {
            openPath(undefined, layout);
          } else {
            openObject(undefined, layout);
          }
        }}
      />
    </div>
  );
}
