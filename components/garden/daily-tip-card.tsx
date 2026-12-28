"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Lightbulb } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { formatDate } from "@/lib/dates";
import type { DailyTip } from "@/lib/daily-tips";
import { useResource } from "@/lib/use-resource";

export function DailyTipCard() {
  const { data: tip, error, loading } = useResource<DailyTip>("/api/daily-tip");

  if (loading && !tip) {
    return (
      <Panel className="min-w-0" aria-labelledby="daily-tip-title">
        <div className="flex items-center gap-2 text-forest-soft" role="status">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          <p id="daily-tip-title" className="text-[10px] font-bold uppercase tracking-[0.14em]">Tipp des Tages</p>
        </div>
        <p className="mt-3 text-sm text-muted">Dein persönlicher Gartentipp wird geladen …</p>
      </Panel>
    );
  }

  if (error || !tip) {
    return (
      <Panel className="min-w-0" aria-labelledby="daily-tip-title">
        <div className="flex items-center gap-2 text-forest-soft">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          <p className="text-[10px] font-bold uppercase tracking-[0.14em]">Tipp des Tages</p>
        </div>
        <h2 id="daily-tip-title" className="mt-3 text-lg font-semibold text-forest">Der Tipp ist gerade nicht verfügbar.</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Die saisonalen Gartentipps bleiben für dich erreichbar.</p>
        <Link href="/#saison" className="mt-3 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-forest hover:underline">
          Saison-Tipps ansehen <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Panel>
    );
  }

  const contextLabel = tip.matchedName
    ? tip.isFallback
      ? `Allgemeiner Pflegetipp für ${tip.matchedName}`
      : `Passend zu ${tip.matchedName}`
    : "Allgemeiner Gartentipp";

  return (
    <Panel className="min-w-0 border-forest/15 bg-[#fbfcfa]" aria-labelledby="daily-tip-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-forest-soft">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          <p className="text-[10px] font-bold uppercase tracking-[0.14em]">Tipp des Tages</p>
        </div>
        <time dateTime={tip.date} className="text-[11px] font-semibold text-muted">{formatDate(tip.date)}</time>
      </div>
      <p className="mt-4 text-[11px] font-semibold text-terracotta">{contextLabel}</p>
      <h2 id="daily-tip-title" className="mt-1 text-xl font-semibold leading-tight tracking-[-0.025em] text-forest">{tip.title}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{tip.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <a
          href={tip.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-forest-soft hover:underline"
        >
          Quelle: {tip.sourceName}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">(öffnet in neuem Tab)</span>
        </a>
        <Link href={tip.href} className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-forest hover:underline">
          {tip.linkLabel} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Panel>
  );
}
