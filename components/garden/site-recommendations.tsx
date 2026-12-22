"use client";

import { Button } from "@/components/ui/button";
import type { BedLayout } from "@/lib/bed-layout";
import type { LibraryPlant } from "@/lib/plant-library";
import {
  getSiteRecommendations,
  recommendationRatingLabels,
  type RecommendationBed,
} from "@/lib/site-recommendations";
import { cn } from "@/lib/utils";

export function SiteRecommendations({
  bed,
  layout,
  gridCellSizeCm,
  onSelect,
  limit = 3,
  className,
}: {
  bed: RecommendationBed;
  layout?: BedLayout;
  gridCellSizeCm?: number | null;
  onSelect?: (plant: LibraryPlant) => void;
  limit?: number;
  className?: string;
}) {
  const recommendations = getSiteRecommendations(bed, gridCellSizeCm, layout).slice(0, limit);
  const requiredMissing = (recommendations[0]?.missing ?? []).filter((item) => !item.includes("optional"));

  return (
    <section className={cn("space-y-3", className)} aria-label="Standortempfehlungen">
      <div>
        <h3 className="text-sm font-semibold text-forest">Passt zu diesem Beet</h3>
        <p className="mt-1 text-xs leading-5 text-muted">Bewertung aus Sonne und Bodenfeuchte; optionale Angaben liefern Zusatzhinweise, keine Ertragsgarantie.</p>
      </div>
      {requiredMissing.length > 0 && (
        <p className="rounded-[10px] bg-paper-deep p-3 text-xs leading-5 text-muted">
          Für eine Bewertung fehlen: {requiredMissing.join(", ")}. Die Angaben können im Beetformular ergänzt werden.
        </p>
      )}
      <div className="space-y-3">
        {recommendations.map((recommendation) => (
          <article key={recommendation.plant.id} className="rounded-[10px] border border-line bg-white p-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-light text-xl" aria-hidden="true">{recommendation.plant.emoji}</span>
              <div className="min-w-0 flex-1">
                <h4 className="font-serif text-lg font-semibold text-forest">{recommendation.plant.name}</h4>
                <p className="text-xs font-medium text-muted">
                  {recommendationRatingLabels[recommendation.rating]}
                  {recommendation.score !== null ? ` · ${recommendation.score}/100` : ""}
                </p>
              </div>
            </div>
            {recommendation.reasons.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs leading-5 text-muted">
                {recommendation.reasons.slice(0, 2).map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            )}
            {recommendation.warnings.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs leading-5 text-terracotta-dark">
                {recommendation.warnings.slice(0, 2).map((warning) => <li key={warning}>Hinweis: {warning}</li>)}
              </ul>
            )}
            {onSelect && (
              <Button variant="secondary" className="mt-3 w-full" onClick={() => onSelect(recommendation.plant)}>
                {recommendation.plant.name} übernehmen
              </Button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
