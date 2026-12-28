import { describe, expect, it } from "vitest";
import example from "../public/gartenplan-beispiel.json";
import {
  createGardenPlanPreview,
  gardenPlanSchema,
  getDefaultSelectedKeys,
  getSelectedGardenPlanItems,
  normalizeGardenPlanText,
} from "./garden-plan";
import type { ExistingGardenData, GardenPlan } from "./garden-plan";

const emptyExisting: ExistingGardenData = { beds: [], reminders: [], seeds: [] };

function createPlan(): GardenPlan {
  return gardenPlanSchema.parse({
    version: 1,
    year: 2027,
    beds: [
      {
        name: "Tomatenbeet",
        plants: [
          { name: "Tomate", planted: "2027-04-15" },
          { name: "Basilikum", planted: "2027-05-01" },
        ],
      },
    ],
    reminders: [{ title: "Tomaten gießen", date: "2027-06-01", type: "giessen" }],
    seeds: [{ name: "Tomate", location: "Kühlschrank" }],
  });
}

describe("gardenPlanSchema", () => {
  it("ergänzt Standardwerte für einen KI-Gartenplan", () => {
    const plan = createPlan();

    expect(plan.beds[0]?.color).toBe("#059669");
    expect(plan.beds[0]?.plants[0]).toMatchObject({
      emoji: "🌱",
      waterNeeds: "mittel",
      status: "gepflanzt",
    });
    expect(plan.reminders[0]?.priority).toBe("normal");
    expect(plan.seeds[0]?.quantity).toBe(1);
  });

  it("akzeptiert geplante Pflanzen im Import", () => {
    const plan = gardenPlanSchema.parse({
      version: 1,
      beds: [{
        name: "Tomatenbeet",
        plants: [{ name: "Tomate", planted: "2027-04-15", status: "geplant" }],
      }],
    });

    expect(plan.beds[0]?.plants[0]?.status).toBe("geplant");
  });

  it("akzeptiert die bereitgestellte Beispiel-JSON-Datei", () => {
    const plan = gardenPlanSchema.parse(example);

    expect(plan.year).toBe(2027);
    expect(plan.beds).toHaveLength(2);
    expect(plan.beds.reduce((total, bed) => total + bed.plants.length, 0)).toBe(3);
  });

  it("lehnt nicht existierende Kalenderdaten ab", () => {
    expect(
      gardenPlanSchema.safeParse({
        version: 1,
        reminders: [{ title: "Gießen", date: "2027-02-31", type: "giessen" }],
      }).success,
    ).toBe(false);
  });

  it("lehnt ein Beetende vor dem Pflanzdatum ab", () => {
    expect(gardenPlanSchema.safeParse({
      version: 1,
      beds: [{
        name: "Beet",
        plants: [{ name: "Tomate", planted: "2027-05-01", bedUntil: "2027-04-30" }],
      }],
    }).success).toBe(false);
  });

  it("lehnt einen leeren Plan und ungültige Erntezeiträume ab", () => {
    expect(gardenPlanSchema.safeParse({ version: 1 }).success).toBe(false);
    expect(
      gardenPlanSchema.safeParse({
        version: 1,
        beds: [
          {
            name: "Beet",
            plants: [
              {
                name: "Tomate",
                planted: "2027-04-15",
                harvestStart: "2027-08-01",
                harvestEnd: "2027-07-01",
              },
            ],
          },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("createGardenPlanPreview", () => {
  it("erkennt vorhandene Daten und schlägt neue Einträge zur Auswahl vor", () => {
    const existing: ExistingGardenData = {
      beds: [
        {
          id: "existing-bed",
          name: " tomatenbeet ",
          plants: [{ name: "Tomate", planted: "2027-04-15" }],
        },
      ],
      reminders: [{ title: "Tomaten gießen", date: "2027-06-01", type: "giessen" }],
      seeds: [{ name: "Tomate", expiry: null, location: "Kühlschrank" }],
    };
    const preview = createGardenPlanPreview(createPlan(), existing);

    expect(preview.counts).toEqual({ beds: 1, plants: 2, reminders: 1, seeds: 1 });
    expect(preview.items.find((item) => item.key === "bed:0")).toMatchObject({
      duplicate: "existing",
    });
    expect(preview.items.find((item) => item.key === "plant:0:0")).toMatchObject({
      duplicate: "existing",
    });
    expect(preview.items.find((item) => item.key === "plant:0:1")).toMatchObject({
      duplicate: null,
      parentKey: "bed:0",
    });
    expect(preview.items.find((item) => item.key === "reminder:0")?.duplicate).toBe("existing");
    expect(preview.items.find((item) => item.key === "seed:0")?.duplicate).toBe("existing");

    const selected = getDefaultSelectedKeys(preview.items);
    expect(selected.has("bed:0")).toBe(true);
    expect(selected.has("plant:0:0")).toBe(false);
    expect(selected.has("plant:0:1")).toBe(true);
    expect(getSelectedGardenPlanItems(preview.items, selected).map((item) => item.key)).toEqual([
      "plant:0:1",
    ]);
  });

  it("führt doppelte Beete in der Datei zusammen und markiert weitere Duplikate", () => {
    const plan = gardenPlanSchema.parse({
      version: 1,
      beds: [
        { name: "Kräuter", plants: [{ name: "Basilikum", planted: "2027-05-01" }] },
        { name: " kräuter ", plants: [{ name: "Basilikum", planted: "2027-05-01" }] },
      ],
      reminders: [
        { title: "Gießen", date: "2027-06-01", type: "giessen" },
        { title: " gießen ", date: "2027-06-01", type: "giessen" },
      ],
      seeds: [
        { name: "Basilikum", expiry: null, location: null },
        { name: "Basilikum", expiry: null, location: null },
      ],
    });
    const preview = createGardenPlanPreview(plan, emptyExisting);

    expect(preview.items.find((item) => item.key === "bed:1")?.duplicate).toBe("file");
    expect(preview.items.find((item) => item.key === "plant:1:0")).toMatchObject({
      duplicate: "file",
      parentKey: "bed:0",
    });
    expect(preview.items.find((item) => item.key === "reminder:1")?.duplicate).toBe("file");
    expect(preview.items.find((item) => item.key === "seed:1")?.duplicate).toBe("file");
  });

  it("unterscheidet aufeinanderfolgende Pflanzungen anhand des Datums", () => {
    const existing: ExistingGardenData = {
      beds: [
        {
          id: "existing-bed",
          name: "Salatbeet",
          plants: [{ name: "Copfsalat", planted: "2027-03-01" }],
        },
      ],
      reminders: [],
      seeds: [],
    };
    const plan = gardenPlanSchema.parse({
      version: 1,
      beds: [
        {
          name: "Salatbeet",
          plants: [{ name: "Copfsalat", planted: "2027-04-01" }],
        },
      ],
    });
    const preview = createGardenPlanPreview(plan, existing);

    expect(preview.items.find((item) => item.key === "plant:0:0")?.duplicate).toBeNull();
  });

  it("unterscheidet Pflanzen und Saatgut mit gleichen Namen aber verschiedener Sorte", () => {
    const plan = gardenPlanSchema.parse({
      version: 1,
      beds: [{ name: "Beet", plants: [
        { name: "Tomate", planted: "2027-04-15", category: "Tomate", variety: "Primabella" },
        { name: "Tomate", planted: "2027-04-15", category: "Tomate", variety: "Golden Queen" },
      ] }],
      seeds: [
        { name: "Tomate", category: "Tomate", variety: "Primabella" },
        { name: "Tomate", category: "Tomate", variety: "Golden Queen" },
      ],
    });
    const preview = createGardenPlanPreview(plan, emptyExisting);

    expect(preview.items.find((item) => item.key === "plant:0:0")?.duplicate).toBeNull();
    expect(preview.items.find((item) => item.key === "plant:0:1")?.duplicate).toBeNull();
    expect(preview.items.find((item) => item.key === "seed:0")?.duplicate).toBeNull();
    expect(preview.items.find((item) => item.key === "seed:1")?.duplicate).toBeNull();
  });

  it("berücksichtigt die Beet-Auswahl bei ausgewählten Pflanzen", () => {
    const preview = createGardenPlanPreview(createPlan(), emptyExisting);
    const selected = new Set(["plant:0:1"]);

    expect(getSelectedGardenPlanItems(preview.items, selected)).toEqual([]);
    expect(normalizeGardenPlanText("  TomATE ")).toBe("tomate");
  });
});
