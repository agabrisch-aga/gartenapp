export const GARDEN_PLAN_ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3] as const;
export const DEFAULT_GARDEN_PLAN_ZOOM = 1;

export function getNextGardenPlanZoom(current: number, direction: -1 | 1) {
  const currentIndex = GARDEN_PLAN_ZOOM_STEPS.findIndex((step) => step === current);
  const safeIndex = currentIndex === -1 ? GARDEN_PLAN_ZOOM_STEPS.indexOf(DEFAULT_GARDEN_PLAN_ZOOM) : currentIndex;
  const nextIndex = Math.max(0, Math.min(GARDEN_PLAN_ZOOM_STEPS.length - 1, safeIndex + direction));
  return GARDEN_PLAN_ZOOM_STEPS[nextIndex] ?? current;
}

export function getGardenPlanGridMetrics(gridColumns: number, zoom: number, desktop: boolean) {
  const cellWidth = (desktop ? 32 : 24) * zoom;
  const gap = desktop ? 8 : 4;
  return {
    cellWidth,
    rowHeight: cellWidth,
    gap,
    gridWidth: gridColumns * cellWidth + (gridColumns - 1) * gap,
  };
}
