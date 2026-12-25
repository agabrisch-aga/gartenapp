export const JOURNAL_ENTRY_TYPES = ["notiz", "erfahrung", "beobachtung", "pflege", "problem", "erfolg"] as const;

export type JournalEntryType = typeof JOURNAL_ENTRY_TYPES[number];
export type JournalEntryView = "alle" | "chronik" | "erfahrungen";

export const JOURNAL_ENTRY_TYPE_LABELS: Record<JournalEntryType, string> = {
  notiz: "Notiz",
  erfahrung: "Erfahrung",
  beobachtung: "Beobachtung",
  pflege: "Pflege",
  problem: "Problem",
  erfolg: "Erfolg",
};

export type JournalEntryListEntry = {
  date?: string | null;
  title?: string | null;
  content: string;
  mood?: string | null;
  entryType?: string | null;
  tags?: string[] | null;
  createdAt: string;
  plant?: { name: string } | null;
  seed?: { name: string } | null;
};

export function isJournalEntryType(value: string): value is JournalEntryType {
  return (JOURNAL_ENTRY_TYPES as readonly string[]).includes(value);
}

export function getJournalEntryTypeLabel(value: string | null | undefined) {
  return value && isJournalEntryType(value) ? JOURNAL_ENTRY_TYPE_LABELS[value] : JOURNAL_ENTRY_TYPE_LABELS.notiz;
}

export function getJournalEntrySubjectName(entry: { plant?: { name: string } | null; seed?: { name: string } | null }) {
  return entry.plant?.name ?? entry.seed?.name ?? null;
}

export function getJournalEntryTitle(
  entry: { title?: string | null; entryType?: string | null },
  subjectName?: string | null,
) {
  const title = entry.title?.trim();
  if (title) {
    return title;
  }
  const label = getJournalEntryTypeLabel(entry.entryType);
  const subject = subjectName?.trim();
  return subject ? `${label} zu ${subject}` : label;
}

export function normalizeJournalTags(tags: readonly string[]) {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const tag of tags) {
    const value = tag.trim().replace(/^#+/, "").replace(/\s+/g, " ");
    const key = value.toLocaleLowerCase("de");
    if (!value || seen.has(key)) {
      continue;
    }
    seen.add(key);
    normalized.push(value);
  }
  return normalized;
}

export function parseJournalTagsInput(value: string) {
  return normalizeJournalTags(value.split(","));
}

export function formatJournalTagsInput(tags: string[] | null | undefined) {
  return normalizeJournalTags(tags ?? []).join(", ");
}

export function getVisibleJournalEntries<T extends JournalEntryListEntry>(
  entries: T[],
  filters: { query: string; type: string; view: JournalEntryView },
) {
  const terms = filters.query.trim().toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    const entryType = entry.entryType ?? "notiz";
    if (filters.view === "chronik" && !entry.date) {
      return false;
    }
    if (filters.view === "erfahrungen" && entryType !== "erfahrung" && entry.date) {
      return false;
    }
    if (filters.type !== "alle" && entryType !== filters.type) {
      return false;
    }
    if (terms.length === 0) {
      return true;
    }
    const subjectName = getJournalEntrySubjectName(entry);
    const haystack = [
      getJournalEntryTitle(entry, subjectName),
      entry.content,
      entry.mood,
      entry.date,
      subjectName,
      getJournalEntryTypeLabel(entryType),
      ...(entry.tags ?? []),
    ].filter(Boolean).join(" ").toLocaleLowerCase("de");
    return terms.every((term) => haystack.includes(term));
  }).sort((a, b) => {
    if (filters.view === "chronik") {
      const dateOrder = (b.date ?? "").localeCompare(a.date ?? "");
      if (dateOrder !== 0) {
        return dateOrder;
      }
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}
