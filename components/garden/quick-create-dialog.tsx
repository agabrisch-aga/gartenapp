"use client";

import { Boxes, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormDrawer } from "@/components/ui/form-drawer";
import { formatGridLength } from "@/lib/garden-plan-layout";
import type { BedLayout } from "@/lib/bed-layout";
import { PATH_MAX_HEIGHT } from "@/lib/bed-layout";
import type { GardenElementType } from "@/lib/garden-plan-editor";

export function QuickCreateDialog({
  layout,
  gridCellSizeCm,
  onClose,
  onSelect,
}: {
  layout: BedLayout | null;
  gridCellSizeCm?: number | null;
  onClose: () => void;
  onSelect: (elementType: GardenElementType, layout: BedLayout) => void;
}) {
  const footprint = layout ?? { layoutX: 0, layoutY: 0, layoutWidth: 1, layoutHeight: 1 };
  const pathDisabled = footprint.layoutHeight > PATH_MAX_HEIGHT;
  return (
    <FormDrawer
      open={Boolean(layout)}
      title="Fläche anlegen"
      description="Wähle, ob die aufgezogene Fläche ein Beet, ein Weg oder ein weiteres Objekt werden soll."
      dirty={false}
      onClose={onClose}
    >
      {layout && (
        <div className="space-y-5">
          <div className="rounded-[10px] border border-line bg-white p-4 text-sm">
            <p className="font-semibold text-forest">{footprint.layoutWidth} × {footprint.layoutHeight} Rasterfelder</p>
            <p className="mt-1 text-muted">
              {formatGridLength(footprint.layoutWidth, gridCellSizeCm)} breit · {formatGridLength(footprint.layoutHeight, gridCellSizeCm)} hoch
            </p>
            <p className="mt-1 text-xs text-muted">Position: Spalte {footprint.layoutX + 1}, Zeile {footprint.layoutY + 1}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Button type="button" onClick={() => onSelect("bed", layout)}>Als Beet anlegen</Button>
            <Button type="button" variant="secondary" disabled={pathDisabled} onClick={() => onSelect("path", layout)}>
              <Route className="h-4 w-4" aria-hidden="true" /> Als Weg anlegen
            </Button>
            <Button type="button" variant="secondary" onClick={() => onSelect("object", layout)}>
              <Boxes className="h-4 w-4" aria-hidden="true" /> Als Objekt anlegen
            </Button>
          </div>
          {pathDisabled && <p className="text-sm text-muted">Wege sind höchstens {PATH_MAX_HEIGHT} Felder hoch. Wähle für diese Fläche ein Beet oder Objekt oder ziehe eine niedrigere Fläche auf.</p>}
          <Button type="button" variant="secondary" onClick={onClose}>Abbrechen</Button>
        </div>
      )}
    </FormDrawer>
  );
}
