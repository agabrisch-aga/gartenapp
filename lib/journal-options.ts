import type { Plant, Seed } from "@/types";
import { getPlantEmoji, suggestPlantEmoji } from "./plant-emoji";

export type JournalOption = {
  key: string;
  id: string;
  kind: "plant" | "seed";
  name: string;
  emoji: string;
  category: string | null;
  variety: string | null;
  location: string | null;
};

export function createJournalOptions(plants: Plant[], seeds: Seed[]): JournalOption[] {
  return [
    ...plants.map((plant) => ({
      key: `plant:${plant.id}`,
      id: plant.id,
      kind: "plant" as const,
      name: plant.name,
      emoji: getPlantEmoji(plant),
      category: plant.category,
      variety: plant.variety,
      location: null,
    })),
    ...seeds.map((seed) => ({
      key: `seed:${seed.id}`,
      id: seed.id,
      kind: "seed" as const,
      name: seed.name,
      emoji: suggestPlantEmoji(seed.name),
      category: seed.category,
      variety: seed.variety,
      location: seed.location,
    })),
  ].sort((a, b) => a.name.localeCompare(b.name, "de") || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));
}

export function searchJournalOptions(options: JournalOption[], query: string, limit = 8) {
  const normalized = query.trim().toLocaleLowerCase("de");
  if (!normalized) {
    return { matches: [], total: 0 };
  }

  const matches = options.filter((option) =>
    [option.name, option.category, option.variety, option.location].some((value) =>
      value?.toLocaleLowerCase("de").includes(normalized),
    ),
  );

  return { matches: matches.slice(0, limit), total: matches.length };
}
