"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarDays, Sprout } from "lucide-react";
import { useEffect, useState } from "react";
import { getSeasonInfo } from "@/lib/season";
import { getSeasonTips } from "@/lib/season-tips";
import { cn } from "@/lib/utils";

type SeasonCardProps = {
  className?: string;
  compact?: boolean;
};

export function SeasonCard({ className, compact = false }: SeasonCardProps) {
  const [date, setDate] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setDate(new Date());
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);

  const season = date ? getSeasonInfo(date) : null;
  const tips = date ? getSeasonTips(date) : [];
  const visibleTips = compact ? tips.slice(0, 1) : tips;
  const remainingLabel = season
    ? season.daysRemaining === 0
      ? "Saisonende heute"
      : `noch ${season.daysRemaining} ${season.daysRemaining === 1 ? "Tag" : "Tage"}`
    : "";

  return (
    <section
      id={compact ? undefined : "saison"}
      className={cn("rounded-panel border border-paper/20 bg-forest p-theme-season text-paper", className)}
      aria-label={compact ? "Saisonverlauf und aktueller Gartentipp" : "Saisonverlauf und Gartentipps"}
    >
      <div className="flex items-center gap-2 text-sage">
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em]">Saisonverlauf</p>
      </div>

      {!season ? (
        <p className="mt-3 text-xs text-sage">Saison wird geladen …</p>
      ) : (
        <>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className={cn("whitespace-nowrap font-sans font-semibold", compact ? "text-base" : "text-xl")}>
              {season.label} · KW {season.week}
            </p>
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-gold">{season.progress} %</span>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper/15"
            role="progressbar"
            aria-label={`${season.label}: ${season.progress} % der Saison vergangen`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={season.progress}
          >
            <div className="h-full rounded-full bg-gold" style={{ width: `${season.progress}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between gap-2 text-[10px] text-sage">
            <span>Tag {season.elapsedDays} von {season.daysInSeason}</span>
            <span>{remainingLabel}</span>
          </div>

          <div className={cn("h-px bg-paper/15", compact ? "my-3" : "my-4")} />

          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-gold" aria-hidden="true" />
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">
              Jetzt im Garten
            </h3>
          </div>
          <ul className={cn("space-y-2", compact ? "mt-2" : "mt-3")}>
            {visibleTips.map((tip) => (
              <li key={tip.id}>
                <Link
                  href={tip.href}
                  className="group block rounded-control border border-paper/10 bg-paper/5 p-3 transition-colors hover:bg-paper/10"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-gold">
                      {tip.category}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-sage" aria-hidden="true" />
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-paper">{tip.title}</span>
                  {!compact && (
                    <>
                      <span className="mt-1 block text-[11px] leading-relaxed text-sage">
                        {tip.description}
                      </span>
                      <span className="mt-2 inline-block text-[10px] font-semibold text-gold group-hover:underline">
                        {tip.linkLabel}
                      </span>
                    </>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          {compact ? (
            <>
              <Link
                href="/#saison"
                className="mt-3 flex min-h-11 items-center justify-between rounded-control px-3 text-xs font-semibold text-gold transition-colors hover:bg-paper/10"
              >
                Alle Tipps anzeigen
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <p className="mt-1 text-[10px] leading-relaxed text-sage">
                Tipps für Mitteleuropa · Region und Wetter beachten.
              </p>
            </>
          ) : (
            <p className="mt-3 text-[10px] leading-relaxed text-sage">
              Allgemeine Empfehlungen für Mitteleuropa. Region und Witterung können abweichen.
            </p>
          )}
        </>
      )}
    </section>
  );
}
