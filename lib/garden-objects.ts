export const GARDEN_OBJECT_TYPES = ["greenhouse", "plant_sack", "pot", "compost", "barrel"] as const;

export type GardenObjectType = typeof GARDEN_OBJECT_TYPES[number];

export const GARDEN_OBJECT_LABELS: Record<GardenObjectType, string> = {
  greenhouse: "Gewächshaus",
  plant_sack: "Pflanzsack",
  pot: "Topf",
  compost: "Komposthaufen",
  barrel: "Tonne",
};

export const GARDEN_OBJECT_ICONS: Record<GardenObjectType, string> = {
  greenhouse: "🏡",
  plant_sack: "🌱",
  pot: "🪴",
  compost: "♻️",
  barrel: "🛢️",
};

export const GARDEN_OBJECT_DEFAULT_COLORS: Record<GardenObjectType, string> = {
  greenhouse: "#7FB3B0",
  plant_sack: "#A98455",
  pot: "#C67B5C",
  compost: "#6F8F4E",
  barrel: "#5B8DEF",
};

export const GARDEN_OBJECT_DEFAULT_LAYOUT: Record<GardenObjectType, { width: number; height: number }> = {
  greenhouse: { width: 4, height: 3 },
  plant_sack: { width: 1, height: 1 },
  pot: { width: 1, height: 1 },
  compost: { width: 3, height: 2 },
  barrel: { width: 1, height: 1 },
};

export function isGardenObjectType(value: string | null | undefined): value is GardenObjectType {
  return Boolean(value && (GARDEN_OBJECT_TYPES as readonly string[]).includes(value));
}

export function requiresGardenObjectVolume(value: string | null | undefined) {
  return value === "plant_sack" || value === "pot" || value === "barrel";
}

export function getGardenObjectLabel(value: string | null | undefined) {
  return isGardenObjectType(value) ? GARDEN_OBJECT_LABELS[value] : "Objekt";
}

export function getGardenObjectIcon(value: string | null | undefined) {
  return isGardenObjectType(value) ? GARDEN_OBJECT_ICONS[value] : "📦";
}

export function getGardenObjectDefaultColor(value: string | null | undefined) {
  return isGardenObjectType(value) ? GARDEN_OBJECT_DEFAULT_COLORS[value] : GARDEN_OBJECT_DEFAULT_COLORS.greenhouse;
}

export function getGardenElementDefaultLayout(value: string | null | undefined) {
  if (isGardenObjectType(value)) {
    return GARDEN_OBJECT_DEFAULT_LAYOUT[value];
  }
  return { width: 2, height: 1 };
}
