import { describe, expect, it } from "vitest";
import {
  formatJournalTagsInput,
  getJournalEntryTitle,
  getVisibleJournalEntries,
  normalizeJournalTags,
  parseJournalTagsInput,
  type JournalEntryListEntry,
} from "./journal-entries";

type TestEntry = JournalEntryListEntry & { id: string };

const entries: TestEntry[] = [
  {
    id: "1",
    date: "2026-06-02",
    title: "Aussaat",
    content: "Tomaten gesät",
    entryType: "notiz",
    tags: [],
    createdAt: "2026-06-02T10:00:00.000Z",
    plant: { name: "Tomate" },
  },
  {
    id: "2",
    date: null,
    title: null,
    content: "Habanero keimt langsam und braucht Wärme",
    entryType: "erfahrung",
    tags: ["Keimung", "Schärfe"],
    createdAt: "2026-06-03T10:00:00.000Z",
    seed: { name: "Habanero" },
  },
  {
    id: "3",
    date: null,
    title: "Topf kontrolliert",
    content: "Basilikum mit gesunden Wurzeln",
    entryType: "beobachtung",
    tags: ["Topf"],
    createdAt: "2026-06-01T10:00:00.000Z",
    plant: { name: "Basilikum" },
  },
  {
    id: "4",
    date: "2026-06-01",
    title: null,
    content: "Habanero im Topf gut gewachsen",
    entryType: "erfahrung",
    tags: ["Topf"],
    createdAt: "2026-06-04T10:00:00.000Z",
    plant: { name: "Habanero" },
  },
];

describe("journal entry helpers", () => {
  it("normalisiert Tags und entfernt Duplikate unabhängig von Großschreibung", () => {
    expect(normalizeJournalTags([" #Keimung ", "keimung", "  sehr   scharf  ", "#"])).toEqual(["Keimung", "sehr scharf"]);
    expect(parseJournalTagsInput("Keimung, Schärfe, keimung")).toEqual(["Keimung", "Schärfe"]);
    expect(formatJournalTagsInput(["Keimung", "Schärfe"])).toBe("Keimung, Schärfe");
  });

  it("erzeugt eine Überschrift aus Typ und Pflanze, wenn der Titel fehlt", () => {
    expect(getJournalEntryTitle(entries[1], "Habanero")).toBe("Erfahrung zu Habanero");
    expect(getJournalEntryTitle(entries[0], "Tomate")).toBe("Aussaat");
    expect(getJournalEntryTitle({ title: null, entryType: "notiz" })).toBe("Notiz");
  });

  it("trennt Chronik und Erfahrungen und sortiert sie passend", () => {
    expect(getVisibleJournalEntries(entries, { query: "", type: "alle", view: "chronik" }).map((entry) => entry.id)).toEqual(["1", "4"]);
    expect(getVisibleJournalEntries(entries, { query: "", type: "alle", view: "erfahrungen" }).map((entry) => entry.id)).toEqual(["4", "2", "3"]);
  });

  it("durchsucht Titel, Inhalt, Pflanzen und Tags und filtert nach Typ", () => {
    expect(getVisibleJournalEntries(entries, { query: "habanero schärfe", type: "alle", view: "alle" }).map((entry) => entry.id)).toEqual(["2"]);
    expect(getVisibleJournalEntries(entries, { query: "habanero", type: "erfahrung", view: "alle" }).map((entry) => entry.id)).toEqual(["4", "2"]);
    expect(getVisibleJournalEntries(entries, { query: "topf", type: "beobachtung", view: "alle" }).map((entry) => entry.id)).toEqual(["3"]);
  });
});
