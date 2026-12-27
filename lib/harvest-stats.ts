import { format } from "date-fns";
import { de } from "date-fns/locale";

export type HarvestStatEntry = {
  plantId: string | null;
  date: string;
  quantity: number;
  plant?: { name: string; emoji: string } | null;
};

export function totalHarvestQuantity(entries: Array<{ quantity: number }>) {
  return entries.reduce((sum, entry) => sum + entry.quantity, 0);
}

export function monthlyHarvestTotals(
  entries: Array<{ date: string; quantity: number }>,
  months = 6,
  now = new Date(),
) {
  const result = Array.from({ length: months }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (months - 1 - index), 1);
    return {
      month: format(date, "yyyy-MM"),
      label: format(date, "MMM", { locale: de }),
      total: 0,
    };
  });
  const byMonth = new Map(result.map((item) => [item.month, item]));

  for (const entry of entries) {
    const item = byMonth.get(entry.date.slice(0, 7));
    if (item) {
      item.total += entry.quantity;
    }
  }

  return result;
}

export function yearlyHarvestTotals(
  entries: Array<{ date: string; quantity: number }>,
  year: number,
) {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) {
    throw new RangeError("Ungültiges Erntejahr.");
  }
  const result = Array.from({ length: 12 }, (_, month) => ({
    month: `${year}-${String(month + 1).padStart(2, "0")}`,
    label: format(new Date(year, month, 1), "MMM", { locale: de }),
    total: 0,
    previousTotal: 0,
  }));

  for (const entry of entries) {
    const entryYear = Number(entry.date.slice(0, 4));
    const monthIndex = Number(entry.date.slice(5, 7)) - 1;
    const item = result[monthIndex];
    if (!item) {
      continue;
    }
    if (entryYear === year) {
      item.total += entry.quantity;
    } else if (entryYear === year - 1) {
      item.previousTotal += entry.quantity;
    }
  }

  return result;
}

export function plantHarvestTotals(entries: HarvestStatEntry[]) {
  const totals = new Map<
    string,
    { plantId: string; name: string; emoji: string; total: number }
  >();

  for (const entry of entries) {
    const key = entry.plantId ?? "unknown";
    const existing = totals.get(key);

    if (existing) {
      existing.total += entry.quantity;
    } else {
      totals.set(key, {
        plantId: key,
        name: entry.plant?.name ?? "Unbekannte Pflanze",
        emoji: entry.plant?.emoji ?? "🌱",
        total: entry.quantity,
      });
    }
  }

  return Array.from(totals.values()).sort((a, b) => b.total - a.total);
}
