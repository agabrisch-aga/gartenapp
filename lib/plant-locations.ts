export const PLANT_LOCATION_TYPES = ["beet", "fruehbeet", "topf", "anzucht"] as const;

export type PlantLocationType = typeof PLANT_LOCATION_TYPES[number];

export const PLANT_LOCATION_LABELS: Record<PlantLocationType, string> = {
  beet: "Beet",
  fruehbeet: "Frühbeet",
  topf: "Topf",
  anzucht: "Anzucht",
};

export function isPlantLocationType(value: string): value is PlantLocationType {
  return (PLANT_LOCATION_TYPES as readonly string[]).includes(value);
}

export function getPlantLocationTypeLabel(value: string | null | undefined) {
  return value && isPlantLocationType(value) ? PLANT_LOCATION_LABELS[value] : PLANT_LOCATION_LABELS.beet;
}

export function getPlantLocationLabel(plant: {
  locationType?: string | null;
  bed?: { name: string } | null;
}) {
  if (plant.locationType && plant.locationType !== "beet") {
    return getPlantLocationTypeLabel(plant.locationType);
  }
  return plant.bed?.name ?? PLANT_LOCATION_LABELS.beet;
}
