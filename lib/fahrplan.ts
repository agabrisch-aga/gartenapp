export type FahrplanBed = {
  id: string;
  name: string;
  layoutX: number | null;
  layoutY: number | null;
  layoutWidth: number | null;
  layoutHeight: number | null;
  sunExposure: string | null;
};

export type FahrplanPlant = {
  id: string;
  name: string;
  bedId: string | null;
  planted: string;
  harvestStart: string | null;
  harvestEnd: string | null;
  bedUntil: string | null;
  status: string;
  category: string | null;
  locationType: string | null;
};

export type FahrplanReminder = {
  id: string;
  title: string;
  date: string;
  priority: string;
  done: boolean;
  type: string;
};

export type FahrplanInterval = {
  start: string;
  end: string;
};

export type FahrplanGap = FahrplanInterval & {
  bedId: string;
  bedName: string;
  bedCode: string;
  days: number;
};

export const FAHRPLAN_CATEGORY_COLORS: Record<string, string> = {
  Tomaten: "#B23A2E",
  Chili: "#C4621A",
  Paprika: "#D89A2B",
  Gurke: "#2C7A56",
  Zucchini: "#6B8E23",
  Kürbis: "#8A6D1F",
  Salat: "#4E9C6B",
  Kohl: "#2E6F79",
  Wurzeln: "#9B7742",
  Zwiebeln: "#C8B68A",
  Kartoffeln: "#A78B5F",
  Hülsenfrüchte: "#6B8E23",
  Gemüse: "#9B7742",
  Kräuter: "#7C8B3A",
};

export const FAHRPLAN_WATER = {
  vorratLiter: 3500,
  dachflaecheM2: 51,
  bedarfWocheLiter: [250, 350],
  bedarfWocheHeissLiter: [500, 550],
  ollas: 30,
  tropfer: "Pflanzsäcke, Gurken B9 und B14",
  kanisterWocheLiter: 150,
  reichweiteNormalWochen: [10, 14],
  reichweiteHitzeWochen: 7,
  besucheProWoche: "2 bis 3",
  ollaVerteilung: "13 Tomaten, 10 Chilis, 7 Reserve",
} as const;

const DAY_MS = 86_400_000;
const monthLabels = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
const monthNames = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const familyOrder = ["Tomaten", "Chili", "Paprika", "Gurke", "Zucchini", "Kürbis", "Salat", "Kohl", "Wurzeln", "Zwiebeln", "Kartoffeln", "Hülsenfrüchte", "Gemüse", "Kräuter"];

function compareFamilies(a: string, b: string) {
  const aIndex = familyOrder.indexOf(a);
  const bIndex = familyOrder.indexOf(b);
  return (aIndex < 0 ? 999 : aIndex) - (bIndex < 0 ? 999 : bIndex) || a.localeCompare(b, "de");
}

function dayNumber(date: string) {
  return Math.floor(Date.parse(`${date}T00:00:00.000Z`) / DAY_MS);
}

function dateFromDay(day: number) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

function addDays(date: string, amount: number) {
  return dateFromDay(dayNumber(date) + amount);
}

function inclusiveDays(interval: FahrplanInterval) {
  return dayNumber(interval.end) - dayNumber(interval.start) + 1;
}

function overlaps(a: FahrplanInterval, b: FahrplanInterval) {
  return a.start <= b.end && b.start <= a.end;
}

export function getFahrplanYear(year: number) {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new RangeError("Ungültiges Fahrplanjahr.");
  }
  const start = `${year}-01-01`;
  const end = `${year}-12-31`;
  return { year, start, end, days: inclusiveDays({ start, end }) };
}

export function getFahrplanMonth(year: number, month: number): FahrplanInterval {
  const padded = String(month).padStart(2, "0");
  return {
    start: `${year}-${padded}-01`,
    end: new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10),
  };
}

export function clampFahrplanInterval(
  interval: FahrplanInterval,
  year: ReturnType<typeof getFahrplanYear>,
): FahrplanInterval | null {
  const start = interval.start < year.start ? year.start : interval.start;
  const end = interval.end > year.end ? year.end : interval.end;
  return start <= end ? { start, end } : null;
}

export function getFahrplanPosition(date: string, year: ReturnType<typeof getFahrplanYear>) {
  return ((dayNumber(date) - dayNumber(year.start)) / year.days) * 100;
}

export function getFahrplanIntervalPosition(
  interval: FahrplanInterval,
  year: ReturnType<typeof getFahrplanYear>,
) {
  const left = getFahrplanPosition(interval.start, year);
  const right = getFahrplanPosition(interval.end, year);
  return { left, width: Math.max(0, right - left) };
}

export function getFahrplanFamily(category: string | null, plantName = "") {
  if (!category) {
    return "Ohne Kategorie";
  }
  if (category === "Tomate" || category === "Tomaten") {
    return "Tomaten";
  }
  if (category === "Gemüse") {
    if (/kartoffel/i.test(plantName)) return "Kartoffeln";
    if (/zwiebel|knoblauch/i.test(plantName)) return "Zwiebeln";
    if (/möhren|rote beete|radieschen/i.test(plantName)) return "Wurzeln";
    if (/erbsen|buschbohnen/i.test(plantName)) return "Hülsenfrüchte";
    if (/spinat/i.test(plantName)) return "Salat";
  }
  return category;
}

export function getFahrplanCategoryColor(category: string | null, plantName = "") {
  return FAHRPLAN_CATEGORY_COLORS[getFahrplanFamily(category, plantName)] ?? "#7A766C";
}

export function getFahrplanBedCode(bed: FahrplanBed, index: number) {
  const match = /\bB(\d+)\b/i.exec(bed.name);
  return match ? `B${Number(match[1])}` : bed.name === "Murmel" ? "Murmel" : `B${index + 1}`;
}

function compareBedCodes(a: string, b: string) {
  if (a === "Murmel") return 1;
  if (b === "Murmel") return -1;
  const aNumber = Number(a.slice(1));
  const bNumber = Number(b.slice(1));
  return (Number.isFinite(aNumber) ? aNumber : 999) - (Number.isFinite(bNumber) ? bNumber : 999) || a.localeCompare(b, "de");
}

export function getFahrplanOccupancy(plant: FahrplanPlant): FahrplanInterval {
  const end = plant.bedUntil ?? plant.harvestEnd ?? plant.planted;
  return {
    start: plant.planted,
    end: end < plant.planted ? plant.planted : end,
  };
}

export function getFahrplanHarvest(plant: FahrplanPlant): FahrplanInterval | null {
  if (!plant.harvestStart && !plant.harvestEnd) {
    return null;
  }
  const occupancy = getFahrplanOccupancy(plant);
  const start = plant.harvestStart ?? plant.harvestEnd ?? occupancy.start;
  const end = plant.harvestEnd ?? plant.harvestStart ?? occupancy.end;
  const clippedStart = start < occupancy.start ? occupancy.start : start;
  const clippedEnd = end > occupancy.end ? occupancy.end : end;
  return clippedStart <= clippedEnd ? { start: clippedStart, end: clippedEnd } : null;
}

function getFahrplanGrowth(plant: FahrplanPlant): FahrplanInterval | null {
  if (!plant.harvestStart) {
    return null;
  }
  const occupancy = getFahrplanOccupancy(plant);
  const end = plant.harvestStart > occupancy.end ? occupancy.end : plant.harvestStart;
  return occupancy.start <= end ? { start: occupancy.start, end } : null;
}

function getFahrplanRest(plant: FahrplanPlant): FahrplanInterval | null {
  if (!plant.harvestEnd) {
    return null;
  }
  const occupancy = getFahrplanOccupancy(plant);
  const start = plant.harvestEnd < occupancy.start ? occupancy.start : plant.harvestEnd;
  return start <= occupancy.end ? { start, end: occupancy.end } : null;
}

function getPlantTimeline(plant: FahrplanPlant, year: ReturnType<typeof getFahrplanYear>) {
  const occupancy = getFahrplanOccupancy(plant);
  const harvest = getFahrplanHarvest(plant);
  const growth = getFahrplanGrowth(plant);
  const rest = getFahrplanRest(plant);
  const clippedOccupancy = clampFahrplanInterval(occupancy, year);
  const clippedHarvest = harvest ? clampFahrplanInterval(harvest, year) : null;
  const clippedGrowth = growth ? clampFahrplanInterval(growth, year) : null;
  const clippedRest = rest ? clampFahrplanInterval(rest, year) : null;
  return {
    ...plant,
    family: getFahrplanFamily(plant.category, plant.name),
    color: getFahrplanCategoryColor(plant.category, plant.name),
    occupancy,
    harvest,
    growth,
    rest,
    clippedOccupancy,
    clippedHarvest,
    clippedGrowth,
    clippedRest,
    startsBeforeYear: plant.planted < year.start,
    position: clippedOccupancy ? getFahrplanIntervalPosition(clippedOccupancy, year) : null,
    harvestPosition: clippedHarvest ? getFahrplanIntervalPosition(clippedHarvest, year) : null,
    growthPosition: clippedGrowth ? getFahrplanIntervalPosition(clippedGrowth, year) : null,
    restPosition: clippedRest ? getFahrplanIntervalPosition(clippedRest, year) : null,
  };
}

export type FahrplanPlantTimeline = ReturnType<typeof getPlantTimeline>;

export function mergeFahrplanIntervals(intervals: FahrplanInterval[]) {
  const sorted = [...intervals].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  const merged: FahrplanInterval[] = [];
  for (const interval of sorted) {
    const current = merged[merged.length - 1];
    if (current && dayNumber(interval.start) <= dayNumber(current.end) + 1) {
      current.end = interval.end > current.end ? interval.end : current.end;
    } else {
      merged.push({ ...interval });
    }
  }
  return merged;
}

export function getFahrplanBedGaps(
  bed: FahrplanBed & { code: string },
  plants: FahrplanPlant[],
  year: ReturnType<typeof getFahrplanYear>,
): FahrplanGap[] {
  const intervals = mergeFahrplanIntervals(plants
    .map((plant) => clampFahrplanInterval(getFahrplanOccupancy(plant), year))
    .filter((interval): interval is FahrplanInterval => interval !== null));
  const gaps: FahrplanInterval[] = [];
  let cursor = year.start;

  for (const interval of intervals) {
    if (cursor < interval.start) {
      gaps.push({ start: cursor, end: addDays(interval.start, -1) });
    }
    cursor = addDays(interval.end, 1);
  }
  if (cursor <= year.end) {
    gaps.push({ start: cursor, end: year.end });
  }

  return gaps
    .map((gap) => ({
      ...gap,
      bedId: bed.id,
      bedName: bed.name,
      bedCode: bed.code,
      days: inclusiveDays(gap),
    }))
    .filter((gap) => gap.days >= 15)
    .sort((a, b) => b.days - a.days || a.start.localeCompare(b.start));
}

function getMonthIntervals(year: number) {
  return Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    label: monthLabels[index],
    interval: getFahrplanMonth(year, index + 1),
  }));
}

function tokenizeReminder(title: string) {
  const stopwords = new Set(["und", "der", "die", "das", "für", "mit", "ab", "im", "ins", "nach", "welle", "vorziehen", "auspflanzen", "pflanzen", "säen", "setzen", "stellen", "erden", "beet", "beete"]);
  return new Set(title
    .toLocaleLowerCase("de")
    .split(/[^a-zäöü0-9]+/i)
    .filter((token) => token.length >= 4 && !stopwords.has(token)));
}

function reminderSharesCulture(a: string, b: string) {
  const aTokens = tokenizeReminder(a);
  const bTokens = tokenizeReminder(b);
  return [...aTokens].some((token) => bTokens.has(token));
}

function getPreSowing(reminders: FahrplanReminder[], selectedYear: number) {
  return reminders
    .filter((reminder) => /vorziehen|anzucht/i.test(reminder.title))
    .flatMap((reminder) => {
      const planting = reminders
        .filter((candidate) => candidate.date > reminder.date && candidate.date.startsWith(String(selectedYear)) && /auspflanzen|pflanzen/i.test(candidate.title) && !/vorziehen|anzucht/i.test(candidate.title) && reminderSharesCulture(reminder.title, candidate.title))
        .sort((a, b) => a.date.localeCompare(b.date))[0];
      if (!planting) {
        return [];
      }
      const weeks = Math.round((dayNumber(planting.date) - dayNumber(reminder.date)) / 7);
      return [{
        id: reminder.id,
        culture: reminder.title,
        preSowingDate: reminder.date,
        plantingDate: planting.date,
        plantingTitle: planting.title,
        weeks,
        note: weeks > 9 ? "braucht Pflanzenlicht" : "",
      }];
    })
    .sort((a, b) => a.preSowingDate.localeCompare(b.preSowingDate) || a.culture.localeCompare(b.culture, "de"));
}

function getDirectSowing(reminders: FahrplanReminder[], selectedYear: number) {
  return reminders
    .filter((reminder) => reminder.date.startsWith(String(selectedYear)) && reminder.type === "samen" && !/vorziehen|anzucht|auspflanzen/i.test(reminder.title))
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, "de"));
}

function getHarvestFamilies(plants: FahrplanPlant[], year: ReturnType<typeof getFahrplanYear>) {
  const families = new Map<string, Set<number>>();
  for (const plant of plants) {
    const harvest = getFahrplanHarvest(plant);
    const clipped = harvest ? clampFahrplanInterval(harvest, year) : null;
    if (!clipped) {
      continue;
    }
    const family = getFahrplanFamily(plant.category, plant.name);
    const months = families.get(family) ?? new Set<number>();
    for (const month of getMonthIntervals(year.year)) {
      if (overlaps(clipped, month.interval)) {
        months.add(month.month);
      }
    }
    families.set(family, months);
  }
  return [...families.entries()]
    .map(([family, months]) => ({
      family,
      color: getFahrplanCategoryColor(family),
      months: Array.from({ length: 12 }, (_, index) => months.has(index + 1)),
    }))
    .sort((a, b) => compareFamilies(a.family, b.family));
}

function getCategoryLegend(plants: FahrplanPlant[], year: ReturnType<typeof getFahrplanYear>) {
  const families = new Set<string>();
  for (const plant of plants) {
    const occupancy = clampFahrplanInterval(getFahrplanOccupancy(plant), year);
    const harvest = getFahrplanHarvest(plant);
    const clippedHarvest = harvest ? clampFahrplanInterval(harvest, year) : null;
    if (!occupancy && !clippedHarvest) {
      continue;
    }
    families.add(getFahrplanFamily(plant.category, plant.name));
  }
  return [...families]
    .sort(compareFamilies)
    .map((family) => ({ family, color: getFahrplanCategoryColor(family) }));
}

export function formatFahrplanDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${day}.${month}.${year}`;
}

export function formatFahrplanNumber(value: number, digits = 2) {
  return new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function buildFahrplan({
  year: selectedYear,
  beds,
  plants,
  reminders,
  referenceDate,
}: {
  year: number;
  beds: FahrplanBed[];
  plants: FahrplanPlant[];
  reminders: FahrplanReminder[];
  referenceDate: string;
}) {
  const year = getFahrplanYear(selectedYear);
  const bedTimelines = beds
    .map((bed, index) => ({ ...bed, code: getFahrplanBedCode(bed, index) }))
    .sort((a, b) => compareBedCodes(a.code, b.code))
    .map((bed) => {
      const bedPlants = plants.filter((plant) => plant.bedId === bed.id);
      const timelines = bedPlants.map((plant) => getPlantTimeline(plant, year));
      const harvestStarts = timelines.flatMap((plant) => plant.clippedHarvest ? [plant.clippedHarvest.start] : []).sort();
      const harvestEnds = timelines.flatMap((plant) => plant.clippedHarvest ? [plant.clippedHarvest.end] : []).sort();
      const firstHarvest = harvestStarts[0] ?? harvestEnds[0] ?? null;
      const lastHarvest = harvestEnds[harvestEnds.length - 1] ?? harvestStarts[harvestStarts.length - 1] ?? null;
      return {
        ...bed,
        areaM2: (bed.layoutWidth ?? 0) * (bed.layoutHeight ?? 0) * 0.0625,
        plants: timelines,
        gaps: getFahrplanBedGaps(bed, bedPlants, year),
        harvestWindow: firstHarvest && lastHarvest ? { start: firstHarvest, end: lastHarvest } : null,
      };
    });
  const months = getMonthIntervals(selectedYear);
  const occupiedMonthly = months.map((month) => ({
    ...month,
    count: bedTimelines.filter((bed) => bed.plants.some((plant) => plant.clippedOccupancy && overlaps(plant.clippedOccupancy, month.interval))).length,
  }));
  const reminderMonthly = months.map((month) => ({
    ...month,
    count: reminders.filter((reminder) => reminder.date >= month.interval.start && reminder.date <= month.interval.end).length,
  }));
  const gaps = bedTimelines.flatMap((bed) => bed.gaps).sort((a, b) => b.days - a.days || a.start.localeCompare(b.start));
  const daysWithoutCulture = gaps.reduce((sum, gap) => sum + gap.days, 0);
  const summerInterval = { start: `${selectedYear}-05-01`, end: `${selectedYear}-09-30` };
  const summerGapDays = gaps.reduce((sum, gap) => {
    const start = gap.start > summerInterval.start ? gap.start : summerInterval.start;
    const end = gap.end < summerInterval.end ? gap.end : summerInterval.end;
    return start <= end ? sum + inclusiveDays({ start, end }) : sum;
  }, 0);
  const peak = [...occupiedMonthly].sort((a, b) => b.count - a.count || a.month - b.month)[0];
  const totalArea = bedTimelines.reduce((sum, bed) => sum + bed.areaM2, 0);
  const planned = plants.filter((plant) => plant.status === "geplant");
  const overdue = planned.filter((plant) => plant.planted < referenceDate);
  const unassigned = plants.filter((plant) => !plant.bedId && !plant.locationType);
  const missingHarvest = plants.filter((plant) => !plant.harvestStart || !plant.harvestEnd);
  const lowWinterMonths = occupiedMonthly
    .filter((month) => month.count < Math.ceil(bedTimelines.length / 2));
  const winterGroups: (typeof lowWinterMonths)[] = [];
  for (const month of lowWinterMonths) {
    const group = winterGroups[winterGroups.length - 1];
    const previous = group?.[group.length - 1];
    if (group && previous && previous.month === month.month - 1 && previous.count === month.count) {
      group.push(month);
    } else {
      winterGroups.push([month]);
    }
  }
  const winterHints = winterGroups.map((group) => {
    const first = group[0];
    if (group.length === 1) {
      return `Wintereinbruch: Im ${first.label} sind nur ${first.count} von ${bedTimelines.length} Beeten belegt.`;
    }
    const labels = group.map((month) => monthNames[month.month - 1]);
    const formattedMonths = labels.length === 2
      ? `${labels[0]} und ${labels[1]}`
      : `${labels.slice(0, -1).join(", ")} und ${labels[labels.length - 1]}`;
    return `${formattedMonths}: nur ${first.count} von ${bedTimelines.length} Beeten belegt.`;
  });
  const seasonGapHints = gaps
    .filter((gap) => gap.days > 30 && gap.start >= `${selectedYear}-05-01` && gap.end <= `${selectedYear}-09-30`)
    .map((gap) => `${gap.bedCode}: Lücke in der Saison (${gap.days} Tage), Kandidat für Salat oder Asia-Salat.`);
  const lateHints = bedTimelines
    .filter((bed) => !bed.plants.some((plant) => plant.clippedOccupancy && overlaps(plant.clippedOccupancy, { start: `${selectedYear}-08-01`, end: year.end })))
    .map((bed) => `${bed.code}: Platz für Feldsalat oder Winterspinat.`);
  const hints = [...seasonGapHints, ...winterHints, ...lateHints].slice(0, 3);

  return {
    year,
    beds: bedTimelines,
    outsidePlants: plants.filter((plant) => !plant.bedId).map((plant) => getPlantTimeline(plant, year)).filter((plant) => plant.clippedOccupancy || plant.clippedHarvest),
    alreadyInSoil: plants.filter((plant) => plant.planted < year.start).map((plant) => ({
      ...getPlantTimeline(plant, year),
      bedCode: bedTimelines.find((bed) => bed.id === plant.bedId)?.code ?? plant.locationType ?? "Ohne Platz",
    })),
    summary: {
      bedCount: beds.length,
      totalArea,
      plantCount: plants.length,
      inBeds: plants.filter((plant) => plant.bedId).length,
      outside: plants.filter((plant) => !plant.bedId).length,
      reminderCount: reminders.length,
      plannedCount: planned.length,
      peakCount: peak?.count ?? 0,
      peakMonth: peak?.label ?? "–",
      daysWithoutCulture,
      averageDaysWithoutCulture: bedTimelines.length > 0 ? Math.round(daysWithoutCulture / bedTimelines.length) : 0,
      summerGapDays,
    },
    occupiedMonthly,
    reminderMonthly,
    gaps,
    hints,
    preSowing: getPreSowing(reminders, selectedYear),
    directSowing: getDirectSowing(reminders, selectedYear),
    harvestFamilies: getHarvestFamilies(plants, year),
    highPriorityReminders: reminders.filter((reminder) => reminder.priority === "hoch" && reminder.date.startsWith(String(selectedYear))).sort((a, b) => a.date.localeCompare(b.date)),
    openPoints: { planned, unassigned, overdue, missingHarvest },
    categoryLegend: getCategoryLegend(plants, year),
  };
}

export type FahrplanReport = ReturnType<typeof buildFahrplan>;
