import { describe, expect, it } from "vitest";
import { DEFAULT_GARDEN_PLAN_ZOOM, GARDEN_PLAN_ZOOM_STEPS, getGardenPlanGridMetrics, getNextGardenPlanZoom } from "./garden-plan-zoom";

describe("garden plan zoom", () => {
  it("wechselt zwischen Zoom-Stufen und begrenzt die Endpunkte", () => {
    expect(DEFAULT_GARDEN_PLAN_ZOOM).toBe(1);
    expect(getNextGardenPlanZoom(1, -1)).toBe(0.75);
    expect(getNextGardenPlanZoom(1, 1)).toBe(1.25);
    expect(getNextGardenPlanZoom(0.5, -1)).toBe(0.5);
    expect(getNextGardenPlanZoom(3, 1)).toBe(3);

    let zoom = 0.5;
    const ascending = [zoom];
    for (let index = 1; index < GARDEN_PLAN_ZOOM_STEPS.length; index += 1) {
      zoom = getNextGardenPlanZoom(zoom, 1);
      ascending.push(zoom);
    }
    expect(ascending).toEqual([...GARDEN_PLAN_ZOOM_STEPS]);
  });

  it("verwendet bei jeder Zoom-Stufe quadratische Zellen", () => {
    const mobileSizes = [12, 18, 24, 30, 36, 48, 60, 72];
    const desktopSizes = [16, 24, 32, 40, 48, 64, 80, 96];
    GARDEN_PLAN_ZOOM_STEPS.forEach((zoom, index) => {
      const mobile = getGardenPlanGridMetrics(50, zoom, false);
      const desktop = getGardenPlanGridMetrics(50, zoom, true);
      expect(mobile.cellWidth).toBe(mobileSizes[index]);
      expect(desktop.cellWidth).toBe(desktopSizes[index]);
      expect(mobile.rowHeight).toBe(mobile.cellWidth);
      expect(desktop.rowHeight).toBe(desktop.cellWidth);
      expect(mobile.gridWidth).toBe(50 * mobile.cellWidth + 49 * mobile.gap);
      expect(desktop.gridWidth).toBe(50 * desktop.cellWidth + 49 * desktop.gap);
    });
  });

  it("berechnet die Grundrasterbreite ohne Änderung der 25-cm-Logik", () => {
    expect(getGardenPlanGridMetrics(12, 1, false)).toEqual({ cellWidth: 24, rowHeight: 24, gap: 4, gridWidth: 332 });
    expect(getGardenPlanGridMetrics(12, 1, true)).toEqual({ cellWidth: 32, rowHeight: 32, gap: 8, gridWidth: 472 });
    expect(getGardenPlanGridMetrics(50, 2, true)).toEqual({ cellWidth: 64, rowHeight: 64, gap: 8, gridWidth: 3592 });
  });
});
