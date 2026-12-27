import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FahrplanPoster } from "@/components/garden/fahrplan-poster";
import { buildFahrplan } from "@/lib/fahrplan";

describe("FahrplanPoster", () => {
  it("rendert drei Balkenabschnitte und nur verwendete Familien", () => {
    const report = buildFahrplan({
      year: 2027,
      beds: [{
        id: "bed-1",
        name: "B1 · Tomaten",
        layoutX: 0,
        layoutY: 0,
        layoutWidth: 4,
        layoutHeight: 4,
        sunExposure: "sonnig",
      }],
      plants: [{
        id: "plant-1",
        name: "Tomate Roma",
        bedId: "bed-1",
        planted: "2027-03-01",
        harvestStart: "2027-05-01",
        harvestEnd: "2027-08-01",
        bedUntil: "2027-10-01",
        status: "gepflanzt",
        category: "Tomate",
        locationType: "beet",
      }],
      reminders: [],
      referenceDate: "2026-12-27",
    });
    const html = renderToString(
      <FahrplanPoster
        report={report}
        garden={{ name: "Testgarten", locationLabel: null, locationLat: null, locationLon: null }}
        referenceDate="2026-12-27"
      />,
    );
    const occurrences = (value: string) => html.split(value).length - 1;

    expect(occurrences("fahrplan-growth-bar")).toBe(1);
    expect(occurrences("fahrplan-harvest-bar")).toBe(1);
    expect(occurrences("fahrplan-rest-bar")).toBe(1);
    expect(html).toContain("opacity:0.45");
    expect(html).toContain("opacity:0.16");
    expect(html).not.toContain("fahrplan-occupancy-bar");
    expect(html).not.toContain("fahrplan-legend-frame");
    expect(html).toContain("fahrplan-legend-growth");
    expect(html).toContain("fahrplan-legend-rest");
    expect(html).toContain(">Tomaten</span>");
    expect(html).toContain("<td>Tomaten</td>");
    expect(html).not.toContain(">Gemüse</span>");
  });
});
