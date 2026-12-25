import type { Seed } from "@/types";

function normalize(value: string) {
  return value.trim().toLocaleLowerCase("de");
}

export function searchSeeds(seeds: Seed[], query: string, limit = 8) {
  const normalized = normalize(query);
  if (!normalized) {
    return { matches: [], total: 0 };
  }

  const matches = seeds
    .filter((seed) => [seed.name, seed.category, seed.variety, seed.location].some((value) =>
      value?.toLocaleLowerCase("de").includes(normalized),
    ))
    .sort((a, b) => {
      const aPrefix = [a.name, a.variety].some((value) => Boolean(value && normalize(value).startsWith(normalized)));
      const bPrefix = [b.name, b.variety].some((value) => Boolean(value && normalize(value).startsWith(normalized)));
      return Number(bPrefix) - Number(aPrefix)
        || a.name.localeCompare(b.name, "de")
        || a.id.localeCompare(b.id);
    });

  return { matches: matches.slice(0, limit), total: matches.length };
}
