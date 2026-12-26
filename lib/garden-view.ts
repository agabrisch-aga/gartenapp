import type { Bed, PhotoWithPlant, PlantWithBed, Reminder } from "@/types";
import { getPlantLocationLabel, getPlantLocationTypeLabel, isPlantLocationType } from "./plant-locations";

export function compareBeds(
  a: Pick<Bed, "id" | "name" | "createdAt">,
  b: Pick<Bed, "id" | "name" | "createdAt">,
) {
  return a.name.localeCompare(b.name, "de") || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

export function getDueReminders(reminders: Reminder[], today: string, limit = 4) {
  return reminders
    .filter((reminder) => !reminder.done && reminder.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
    .slice(0, limit);
}

export function getLatestPhotoByPlant(photos: PhotoWithPlant[]) {
  const latest = new Map<string, PhotoWithPlant>();
  for (const photo of photos) {
    if (!photo.plantId) {
      continue;
    }
    const current = latest.get(photo.plantId);
    if (
      !current ||
      photo.date.localeCompare(current.date) > 0 ||
      (photo.date === current.date && photo.createdAt.localeCompare(current.createdAt) > 0)
    ) {
      latest.set(photo.plantId, photo);
    }
  }
  return latest;
}

export function filterPlants(plants: PlantWithBed[], query: string, bedId: string) {
  const terms = query.trim().toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
  return plants.filter((plant) => {
    if (bedId && isPlantLocationType(bedId) && plant.locationType !== bedId) {
      return false;
    }
    if (bedId && !isPlantLocationType(bedId) && plant.bedId !== bedId) {
      return false;
    }
    const haystack = [
      plant.name,
      getPlantLocationLabel(plant),
      getPlantLocationTypeLabel(plant.locationType),
      plant.companion,
      plant.sunNeed,
      plant.height,
      plant.spacing,
    ].filter(Boolean).join(" ").toLocaleLowerCase("de");
    return terms.every((term) => haystack.includes(term));
  });
}
