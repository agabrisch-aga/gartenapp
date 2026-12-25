import { findPlantLibraryEntry, type MonthRange } from "./plant-library";

export type CalendarCategory = "aussaat" | "pflanzung" | "ernte" | "pflege";
export type CalendarEventSource = "empfehlung" | "eingetragen" | "geerntet";

export type CalendarEvent = {
  id: string;
  category: CalendarCategory;
  source: CalendarEventSource;
  title: string;
  plantName: string;
  plantId?: string;
  harvestEntryId?: string;
  reminderId?: string;
};

export type CalendarReminderCandidate = {
  id: string;
  title: string;
  date: string;
  type: "samen" | "pflege" | "ernte";
  priority: "normal";
  plantName: string;
  source: "empfehlung" | "eingetragen";
};

export type CalendarPlant = {
  id: string;
  name: string;
  planted: string;
  harvestStart: string | null;
  harvestEnd: string | null;
};

export type CalendarHarvestEntry = {
  id: string;
  date: string;
  quantity: number;
  plant: { name: string };
};

export type CalendarReminder = {
  id: string;
  title: string;
  date: string;
  type: string;
};

type RecommendationStage = {
  key: "sowingIndoors" | "sowingOutdoors" | "planting" | "harvest";
  category: CalendarCategory;
  action: string;
  reminderType: CalendarReminderCandidate["type"];
};

const recommendationStages: RecommendationStage[] = [
  { key: "sowingIndoors", category: "aussaat", action: "drinnen aussäen", reminderType: "samen" },
  { key: "sowingOutdoors", category: "aussaat", action: "im Freien aussäen", reminderType: "samen" },
  { key: "planting", category: "pflanzung", action: "auspflanzen", reminderType: "pflege" },
  { key: "harvest", category: "ernte", action: "Erntezeitraum beachten", reminderType: "ernte" },
];

const monthLabels = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];

function calendarTitle(plantName: string, action: string) {
  const suffix = ` ${action}`;
  const available = Math.max(1, 100 - suffix.length);
  const name = plantName.trim();
  const shortened = name.length > available ? `${name.slice(0, Math.max(1, available - 1))}…` : name;
  return `${shortened}${suffix}`;
}

function padMonth(month: number) {
  return String(month).padStart(2, "0");
}

export function getMonthRangeDates(year: number, range: MonthRange) {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) {
    throw new RangeError("Ungültiges Kalenderjahr.");
  }
  const start = `${year}-${padMonth(range.start)}-01`;
  const end = new Date(Date.UTC(year, range.end, 0)).toISOString().slice(0, 10);
  return { start, end };
}

export function formatMonthRange(range: MonthRange) {
  const start = monthLabels[range.start - 1];
  const end = monthLabels[range.end - 1];
  return range.start === range.end ? start : `${start}–${end}`;
}

function isMonthStartInRange(date: string, range: MonthRange) {
  const month = Number(date.slice(5, 7));
  return date.endsWith("-01") && month >= range.start && month <= range.end;
}

function hasHarvestOn(plant: CalendarPlant, date: string) {
  return date === plant.harvestStart || date === plant.harvestEnd;
}

function getReminderCategory(type: string): CalendarCategory {
  if (type === "samen") {
    return "aussaat";
  }
  if (type === "ernte") {
    return "ernte";
  }
  return "pflege";
}

export function getCalendarEventsForDate(
  date: string,
  plants: CalendarPlant[],
  harvestEntries: CalendarHarvestEntry[],
  reminders: CalendarReminder[] = [],
): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  for (const plant of plants) {
    const guide = findPlantLibraryEntry(plant.name)?.cultivation;
    if (guide) {
      for (const stage of recommendationStages) {
        const range = guide[stage.key];
        if (range && isMonthStartInRange(date, range)) {
          events.push({
            id: `${plant.id}:${stage.key}:${date}`,
            category: stage.category,
            source: "empfehlung",
            title: calendarTitle(plant.name, stage.action),
            plantName: plant.name,
          });
        }
      }
    }

    if (plant.planted === date) {
      events.push({
        id: `${plant.id}:planted:${date}`,
        category: "pflanzung",
        source: "eingetragen",
        title: calendarTitle(plant.name, "Pflanzdatum eingetragen"),
        plantName: plant.name,
        plantId: plant.id,
      });
    }

    if (hasHarvestOn(plant, date)) {
      events.push({
        id: `${plant.id}:harvest:${date}`,
        category: "ernte",
        source: "eingetragen",
        title: calendarTitle(plant.name, "eingetragener Erntezeitraum"),
        plantName: plant.name,
        plantId: plant.id,
      });
    }
  }

  for (const entry of harvestEntries) {
    if (entry.date === date) {
      events.push({
        id: `${entry.id}:harvested:${date}`,
        category: "ernte",
        source: "geerntet",
        title: calendarTitle(entry.plant.name, `${entry.quantity.toFixed(1)} kg geerntet`),
        plantName: entry.plant.name,
        harvestEntryId: entry.id,
      });
    }
  }

  for (const reminder of reminders) {
    if (reminder.date === date) {
      events.push({
        id: `${reminder.id}:reminder:${date}`,
        category: getReminderCategory(reminder.type),
        source: "eingetragen",
        title: reminder.title,
        plantName: reminder.title,
        reminderId: reminder.id,
      });
    }
  }

  return events.sort((a, b) => a.title.localeCompare(b.title, "de"));
}

export function getCalendarReminderKey(title: string, date: string, type: string) {
  return `${title.trim().toLocaleLowerCase("de")}|${date}|${type}`;
}

export function selectNewCalendarReminders<T extends { title: string; date: string; type: string }>(
  items: T[],
  existing: Array<{ title: string; date: string; type: string }>,
) {
  const keys = new Set(existing.map((item) => getCalendarReminderKey(item.title, item.date, item.type)));
  const fresh: T[] = [];
  let skipped = 0;

  for (const item of items) {
    const key = getCalendarReminderKey(item.title, item.date, item.type);
    if (keys.has(key)) {
      skipped += 1;
      continue;
    }
    keys.add(key);
    fresh.push(item);
  }

  return { items: fresh, skipped };
}

export function getCalendarReminderCandidates(month: string, plants: CalendarPlant[]): CalendarReminderCandidate[] {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return [];
  }

  const year = Number(month.slice(0, 4));
  const candidates = new Map<string, CalendarReminderCandidate>();

  function add(candidate: CalendarReminderCandidate) {
    const key = getCalendarReminderKey(candidate.title, candidate.date, candidate.type);
    if (!candidates.has(key)) {
      candidates.set(key, candidate);
    }
  }

  for (const plant of plants) {
    if (plant.planted.startsWith(month)) {
      add({
        id: `${plant.id}:actual-planting:${plant.planted}`,
        title: calendarTitle(plant.name, "pflanzen"),
        date: plant.planted,
        type: "pflege",
        priority: "normal",
        plantName: plant.name,
        source: "eingetragen",
      });
    }

    if (plant.harvestStart?.startsWith(month)) {
      add({
        id: `${plant.id}:actual-harvest:${plant.harvestStart}`,
        title: calendarTitle(plant.name, "Erntebeginn"),
        date: plant.harvestStart,
        type: "ernte",
        priority: "normal",
        plantName: plant.name,
        source: "eingetragen",
      });
    }

    const guide = findPlantLibraryEntry(plant.name)?.cultivation;
    if (!guide) {
      continue;
    }

    for (const stage of recommendationStages) {
      const range = guide[stage.key];
      if (!range) {
        continue;
      }
      const dates = getMonthRangeDates(year, range);
      const monthStart = `${month}-01`;
      if (monthStart < dates.start || monthStart > dates.end) {
        continue;
      }
      add({
        id: `${plant.id}:${stage.key}:${monthStart}`,
        title: calendarTitle(plant.name, stage.action),
        date: monthStart,
        type: stage.reminderType,
        priority: "normal",
        plantName: plant.name,
        source: "empfehlung",
      });
    }
  }

  return [...candidates.values()].sort((a, b) =>
    a.date.localeCompare(b.date) || a.title.localeCompare(b.title, "de"),
  );
}
