"use client";

import { Trash2 } from "lucide-react";
import { CategorySelect } from "@/components/garden/category-select";
import { SeedSearchPicker } from "@/components/garden/seed-search-picker";
import { useState, type FormEvent } from "react";
import { SiteRecommendations } from "@/components/garden/site-recommendations";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { FormDrawer } from "@/components/ui/form-drawer";
import { apiRequest } from "@/lib/client-api";
import { BED_GRID_COLUMNS, BED_GRID_MAX_ROWS } from "@/lib/bed-layout";
import { today } from "@/lib/dates";
import { formatMonthRange, getMonthRangeDates } from "@/lib/garden-calendar";
import { compareBeds } from "@/lib/garden-view";
import { getGardenPlanEntries } from "@/lib/garden-plan-layout";
import { getPlantEmoji, PLANT_EMOJI_OPTIONS, suggestPlantEmoji } from "@/lib/plant-emoji";
import { PLANT_LOCATION_LABELS, PLANT_LOCATION_TYPES } from "@/lib/plant-locations";
import { findPlantLibraryEntry, type LibraryPlant } from "@/lib/plant-library";
import { cn } from "@/lib/utils";
import { plantInputSchema } from "@/lib/validations";
import { useResource } from "@/lib/use-resource";
import type { BedWithPlants, GardenPath, PlantWithBed, Seed } from "@/types";

type PlantFormValue = {
  name: string;
  seedId: string;
  category: string;
  variety: string;
  emoji: string;
  bedId: string;
  locationType: string;
  planted: string;
  bedUntil: string;
  harvestStart: string;
  harvestEnd: string;
  waterNeeds: string;
  status: string;
  sunNeed: string;
  height: string;
  spacing: string;
  companion: string;
};

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1 text-sm text-terracotta">{message}</p> : null;
}

export function PlantForm({
  beds,
  paths = [],
  gridCellSizeCm,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  plant,
  initialBedId,
  categories = [],
  onClose,
  onSaved,
}: {
  beds: BedWithPlants[];
  paths?: GardenPath[];
  gridCellSizeCm?: number | null;
  gridRows?: number;
  gridColumns?: number;
  plant?: PlantWithBed | null;
  initialBedId?: string | null;
  categories?: readonly string[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initialEmojiSuggestion = plant ? suggestPlantEmoji(plant.name) : "🌱";
  const initial: PlantFormValue = {
    name: plant?.name ?? "",
    seedId: plant?.seedId ?? "",
    category: plant?.category ?? "",
    variety: plant?.variety ?? "",
    emoji: plant ? getPlantEmoji(plant) : "🌱",
    bedId: plant?.bedId ?? initialBedId ?? "",
    locationType: plant?.locationType ?? (initialBedId || beds.length > 0 ? "beet" : "topf"),
    planted: plant?.planted ?? today(),
    bedUntil: plant?.bedUntil ?? "",
    harvestStart: plant?.harvestStart ?? "",
    harvestEnd: plant?.harvestEnd ?? "",
    waterNeeds: plant?.waterNeeds ?? "mittel",
    status: plant?.status ?? "gepflanzt",
    sunNeed: plant?.sunNeed ?? "",
    height: plant?.height ?? "",
    spacing: plant?.spacing ?? "",
    companion: plant?.companion ?? "",
  };
  const [form, setForm] = useState<PlantFormValue>(initial);
  const { data: seeds, loading: seedsLoading } = useResource<Seed[]>("/api/seeds");
  const [emojiTouched, setEmojiTouched] = useState(Boolean(plant && plant.emoji !== "🌱" && plant.emoji !== initialEmojiSuggestion));
  const [detailsOpen, setDetailsOpen] = useState(Boolean(plant));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const sortedBeds = [...beds].sort(compareBeds);
  const selectedBed = form.locationType === "beet" ? beds.find((bed) => bed.id === form.bedId) ?? null : null;
  const selectedBedEntry = getGardenPlanEntries(beds, paths, gridRows, gridColumns)
    .find((entry) => entry.bed.elementType === "bed" && entry.bed.source.id === form.bedId);
  const libraryPlant = findPlantLibraryEntry(form.name);
  const cultivationGuide = libraryPlant?.cultivation;
  const plantedYear = Number(form.planted.slice(0, 4));
  const canSuggestCultivation = Boolean(
    cultivationGuide && /^\d{4}-\d{2}-\d{2}$/.test(form.planted) && plantedYear >= 1000,
  );

  function updateForm(field: keyof PlantFormValue, value: string) {
    if (field === "emoji") {
      setEmojiTouched(true);
    }
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateLocationType(locationType: string) {
    setForm((current) => ({
      ...current,
      locationType,
      bedId: locationType === "beet" ? current.bedId || initialBedId || "" : "",
    }));
  }

  function selectSeed(seedId: string) {
    const seed = seeds?.find((item) => item.id === seedId);
    setForm((current) => ({
      ...current,
      seedId,
      name: seed ? seed.name : current.name,
      category: seed ? seed.category ?? "" : current.category,
      variety: seed ? seed.variety ?? "" : current.variety,
      emoji: !emojiTouched && seed ? suggestPlantEmoji(seed.name) : current.emoji,
    }));
  }

  function updateName(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      emoji: emojiTouched ? current.emoji : suggestPlantEmoji(value),
    }));
  }

  function applyRecommendation(plant: LibraryPlant) {
    setEmojiTouched(true);
    setForm((current) => ({
      ...current,
      name: plant.name,
      emoji: plant.emoji,
      sunNeed: plant.sunNeed,
      waterNeeds: plant.waterNeeds,
      spacing: plant.spacing,
      companion: plant.companion,
    }));
  }

  function applyCultivationDates() {
    if (!cultivationGuide || !canSuggestCultivation) {
      return;
    }
    try {
      const harvest = getMonthRangeDates(plantedYear, cultivationGuide.harvest);
      setForm((current) => ({
        ...current,
        harvestStart: harvest.start,
        harvestEnd: harvest.end,
        bedUntil: current.bedUntil || harvest.end,
      }));
      setError(null);
    } catch {
      setError("Der Erntezeitraum konnte nicht vorgeschlagen werden.");
    }
  }

  function requestClose() {
    if (!dirty || window.confirm("Ungespeicherte Eingaben verwerfen?")) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = plantInputSchema.safeParse({
      ...form,
      bedId: form.locationType === "beet" ? form.bedId : null,
      seedId: form.seedId || null,
      category: form.category || null,
      variety: form.variety || null,
      bedUntil: form.locationType === "beet" ? form.bedUntil || null : null,
      harvestStart: form.harvestStart || null,
      harvestEnd: form.harvestEnd || null,
      sunNeed: form.sunNeed || null,
      height: form.height || null,
      spacing: form.spacing || null,
      companion: form.companion || null,
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      setError(parsed.error.issues.find((issue) => !["name", "bedId", "locationType", "planted", "bedUntil"].includes(String(issue.path[0])))?.message ?? null);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await apiRequest("/api/plants", plant ? "PUT" : "POST", plant ? { ...parsed.data, id: plant.id } : parsed.data);
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!plant || !window.confirm(`Pflanze "${plant.name}" löschen?`)) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await apiRequest("/api/plants", "DELETE", { id: plant.id });
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <FormDrawer open title={plant ? "Pflanze bearbeiten" : "Pflanze hinzufügen"} description="Die wichtigsten Angaben zuerst, Details bei Bedarf." dirty={dirty} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
          <fieldset disabled={saving || deleting} className="space-y-5">
            <div>
              <SeedSearchPicker
                seeds={seeds ?? []}
                value={form.seedId}
                onChange={selectSeed}
                disabled={saving || deleting}
                loading={seedsLoading}
                invalid={Boolean(fieldErrors.seedId)}
                autoFocus={!plant}
              />
              <p className="mt-1 text-xs text-muted">Name, Kategorie und Sorte werden aus dem Saatgut übernommen.</p>
              <FieldError id="plant-seed-error" message={fieldErrors.seedId} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <CategorySelect value={form.category} categories={[...categories, ...(seeds ?? []).flatMap((seed) => seed.category ? [seed.category] : [])]} onChange={(category) => updateForm("category", category)} />
              <div>
                <Field label="Sorte (optional)">
                  <Input value={form.variety} onChange={(event) => updateForm("variety", event.target.value)} maxLength={100} placeholder="z. B. Primabella" aria-invalid={Boolean(fieldErrors.variety)} />
                </Field>
                <FieldError id="plant-variety-error" message={fieldErrors.variety} />
              </div>
            </div>
            <div>
              <Field label="Name">
                <Input data-autofocus={plant ? true : undefined} value={form.name} onChange={(event) => updateName(event.target.value)} placeholder="z. B. Tomate Primabella" required maxLength={100} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "plant-name-error" : undefined} />
              </Field>
              <FieldError id="plant-name-error" message={fieldErrors.name} />
            </div>
            <div>
              <Field label="Symbol / Emoji">
                <Input value={form.emoji} onChange={(event) => updateForm("emoji", event.target.value)} maxLength={8} required aria-invalid={Boolean(fieldErrors.emoji)} />
              </Field>
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6" role="group" aria-label="Schnellauswahl Pflanzensymbol">
                {PLANT_EMOJI_OPTIONS.map((option) => (
                  <button
                    key={option.emoji}
                    type="button"
                    aria-pressed={form.emoji === option.emoji}
                    onClick={() => updateForm("emoji", option.emoji)}
                    className={cn(
                      "flex min-h-12 min-w-11 flex-col items-center justify-center gap-0.5 rounded-[10px] border px-1 py-1.5 text-forest",
                      form.emoji === option.emoji ? "border-forest bg-sage-light ring-2 ring-forest/20" : "border-line bg-white hover:bg-paper",
                    )}
                  >
                    <span className="text-xl leading-none" aria-hidden="true">{option.emoji}</span>
                    <span className="max-w-full truncate text-[9px] leading-3">{option.label}</span>
                  </button>
                ))}
              </div>
              {fieldErrors.emoji && <FieldError id="plant-emoji-error" message={fieldErrors.emoji} />}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Field label="Standort">
                  <Select value={form.locationType} onChange={(event) => updateLocationType(event.target.value)} aria-invalid={Boolean(fieldErrors.locationType)}>
                    {PLANT_LOCATION_TYPES.map((locationType) => (
                      <option key={locationType} value={locationType}>{PLANT_LOCATION_LABELS[locationType]}</option>
                    ))}
                  </Select>
                </Field>
                <FieldError id="plant-location-error" message={fieldErrors.locationType} />
              </div>
              {form.locationType === "beet" ? (
                <div>
                  <Field label="Beet">
                    <Select value={form.bedId} onChange={(event) => updateForm("bedId", event.target.value)} required aria-invalid={Boolean(fieldErrors.bedId)} aria-describedby={fieldErrors.bedId ? "plant-bed-error" : undefined}>
                      <option value="">Beet auswählen</option>
                      {sortedBeds.map((bed) => <option key={bed.id} value={bed.id}>{bed.name}</option>)}
                    </Select>
                  </Field>
                  <FieldError id="plant-bed-error" message={fieldErrors.bedId} />
                  {sortedBeds.length === 0 && <p className="mt-1 text-xs text-muted">Lege ein Beet an oder wähle Frühbeet, Topf oder Anzucht.</p>}
                </div>
              ) : (
                <p className="self-end pb-3 text-xs leading-5 text-muted">Die Pflanze wird ohne Beetzuordnung gespeichert.</p>
              )}
            </div>
            {selectedBed && (
              <SiteRecommendations
                bed={selectedBed}
                layout={selectedBedEntry?.layout}
                gridCellSizeCm={gridCellSizeCm}
                onSelect={applyRecommendation}
              />
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Field label="Pflanzdatum">
                  <Input type="date" value={form.planted} onChange={(event) => updateForm("planted", event.target.value)} required aria-invalid={Boolean(fieldErrors.planted)} aria-describedby={fieldErrors.planted ? "plant-date-error" : undefined} />
                </Field>
                <FieldError id="plant-date-error" message={fieldErrors.planted} />
              </div>
              {form.locationType === "beet" && (
                <div>
                  <Field label="Beet belegt bis (optional)">
                    <Input type="date" value={form.bedUntil} min={form.planted} onChange={(event) => updateForm("bedUntil", event.target.value)} aria-invalid={Boolean(fieldErrors.bedUntil)} aria-describedby={fieldErrors.bedUntil ? "bed-until-error" : "bed-until-hint"} />
                  </Field>
                  <FieldError id="bed-until-error" message={fieldErrors.bedUntil} />
                  {!fieldErrors.bedUntil && <p id="bed-until-hint" className="mt-1 text-xs leading-5 text-muted">Leer = weiterhin belegt. Das Ernteende kann abweichen.</p>}
                </div>
              )}
            </div>

            <details className="rounded-[10px] border border-line bg-white p-4" open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}>
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-forest">Optionale Details</summary>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Status">
                  <Select value={form.status} onChange={(event) => updateForm("status", event.target.value)}>
                    <option value="geplant">geplant</option>
                    <option value="gepflanzt">gepflanzt</option>
                    <option value="wachsend">wachsend</option>
                    <option value="erntereif">erntereif</option>
                  </Select>
                </Field>
                <Field label="Erntebeginn">
                  <Input type="date" value={form.harvestStart} onChange={(event) => updateForm("harvestStart", event.target.value)} />
                </Field>
                <Field label="Ernteende">
                  <Input type="date" value={form.harvestEnd} onChange={(event) => updateForm("harvestEnd", event.target.value)} />
                </Field>
                {cultivationGuide && canSuggestCultivation && (
                  <div className="rounded-[10px] border border-line bg-paper p-3 sm:col-span-2">
                    <p className="text-sm font-semibold text-forest">Kulturzeiten für {libraryPlant?.name}</p>
                    <p className="mt-1 text-xs leading-5 text-muted">Richtwerte für Mitteleuropa im Pflanzjahr {plantedYear}.</p>
                    <ul className="mt-2 space-y-1 text-xs text-muted">
                      {cultivationGuide.sowingIndoors && <li>Drinnen aussäen: {formatMonthRange(cultivationGuide.sowingIndoors)}</li>}
                      {cultivationGuide.sowingOutdoors && <li>Im Freien aussäen: {formatMonthRange(cultivationGuide.sowingOutdoors)}</li>}
                      {cultivationGuide.planting && <li>Auspflanzen: {formatMonthRange(cultivationGuide.planting)}</li>}
                      <li>Ernte: {formatMonthRange(cultivationGuide.harvest)}</li>
                    </ul>
                    <Button type="button" variant="secondary" className="mt-3" onClick={applyCultivationDates}>
                      Erntezeitraum vorschlagen
                    </Button>
                    <p className="mt-2 text-xs leading-5 text-muted">Der Klick ersetzt die beiden Erntefelder und schlägt das Ernteende auch für ein leeres Feld „Beet belegt bis“ vor.</p>
                  </div>
                )}
                <Field label="Wasserbedarf">
                  <Select value={form.waterNeeds} onChange={(event) => updateForm("waterNeeds", event.target.value)}>
                    <option value="niedrig">niedrig</option>
                    <option value="mittel">mittel</option>
                    <option value="hoch">hoch</option>
                  </Select>
                </Field>
                <Field label="Sonnenbedarf">
                  <Input value={form.sunNeed} onChange={(event) => updateForm("sunNeed", event.target.value)} placeholder="z. B. sonnig" maxLength={100} />
                </Field>
                <Field label="Höhenbeschreibung">
                  <Input value={form.height} onChange={(event) => updateForm("height", event.target.value)} placeholder="z. B. 80–120 cm" maxLength={100} aria-invalid={Boolean(fieldErrors.height)} />
                </Field>
                <Field label="Pflanzabstand">
                  <Input value={form.spacing} onChange={(event) => updateForm("spacing", event.target.value)} placeholder="z. B. 40 cm" maxLength={100} />
                </Field>
                <Field label="Begleitpflanze">
                  <Input value={form.companion} onChange={(event) => updateForm("companion", event.target.value)} placeholder="z. B. Basilikum" maxLength={100} />
                </Field>
              </div>
            </details>
          </fieldset>
          {error && <p role="alert" className="rounded-[10px] bg-terracotta-light p-3 text-sm text-terracotta-dark">{error}</p>}
          <div className="flex flex-wrap gap-3 border-t border-line pt-5">
            <Button type="submit" disabled={saving || deleting}>{saving ? "Speichere …" : plant ? "Änderungen speichern" : "Pflanze anlegen"}</Button>
            <Button variant="secondary" onClick={requestClose} disabled={saving || deleting}>Abbrechen</Button>
          </div>
          {plant && (
            <div className="border-t border-line pt-5">
              <Button variant="secondary" className="text-terracotta" onClick={() => void remove()} disabled={saving || deleting}>
                <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleting ? "Lösche …" : "Pflanze löschen"}
              </Button>
            </div>
          )}
      </form>
    </FormDrawer>
  );
}
