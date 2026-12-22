"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarDays, Sprout } from "lucide-react";
import { useEffect, useState } from "react";
import { getSeasonInfo } from "@/lib/season";
import { getSeasonTips } from "@/lib/season-tips";
import { cn } from "@/lib/utils";

export function SeasonCard({ className }: { className?: string }) {
  const [date, setDate] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setDate(new Date());
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);

  const season = date ? getSeasonInfo(date) : null;
  const tips = date ? getSeasonTips(date) : [];
  const remainingLabel = season
    ? season.daysRemaining === 0
      ? "Saisonende heute"
      : `noch ${season.daysRemaining} ${season.daysRemaining === 1 ? "Tag" : "Tage"}`
    : "";

  return (
    <section
      className={cn("rounded-2xl border border-paper/20 bg-forest p-4 text-paper", className)}
      aria-label="Saisonverlauf und Gartentipps"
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
            <p className="font-serif text-xl font-semibold">
              {season.label} · KW {season.week}
            </p>
            <span className="text-xs font-semibold text-gold">{season.progress} %</span>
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

          <div className="my-4 h-px bg-paper/15" />

          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-gold" aria-hidden="true" />
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">
              Jetzt im Garten
            </h3>
          </div>
          <ul className="mt-3 space-y-2">
            {tips.map((tip) => (
              <li key={tip.id}>
                <Link
                  href={tip.href}
                  className="group block rounded-xl border border-paper/10 bg-paper/5 p-3 transition-colors hover:bg-paper/10"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-gold">
                      {tip.category}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-sage" aria-hidden="true" />
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-paper">{tip.title}</span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-sage">
                    {tip.description}
                  </span>
                  <span className="mt-2 inline-block text-[10px] font-semibold text-gold group-hover:underline">
                    {tip.linkLabel}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[10px] leading-relaxed text-sage">
            Allgemeine Empfehlungen für Mitteleuropa. Region und Witterung können abweichen.
          </p>
        </>
      )}
    </section>
  );
}
