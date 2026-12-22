"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mic, Sprout } from "lucide-react";

const pageLabels: Record<string, string> = {
  "/": "Dashboard",
  "/beete": "Beete & Pflanzen",
  "/bibliothek": "Bibliothek",
  "/ernte": "Ernte",
  "/wetter": "Wetter",
  "/statistik": "Statistik",
  "/analyse": "KI-Analyse",
  "/diktat": "Diktat",
  "/photos": "Photo-Journal",
  "/tagebuch": "Tagebuch",
  "/samen": "Saatgut",
  "/erinnerungen": "Erinnerungen",
  "/import": "Gartenplan importieren",
  "/menue": "Mehr",
};

export function Header() {
  const pathname = usePathname();
  const page = pageLabels[pathname] ?? "Mein Garten";
  const date = new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <header className="border-b border-forest bg-forest text-paper lg:border-line lg:bg-white/80 lg:text-ink lg:backdrop-blur">
      <div className="mobile-header flex items-center justify-between gap-3 px-4 pb-3 lg:hidden">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 rounded-xl"
          aria-label="Garten-App Dashboard"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-paper/35 text-gold">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-serif text-xl font-semibold tracking-wide">GARTEN.</span>
            <span className="mt-0.5 block truncate text-[10px] uppercase tracking-[0.14em] text-sage">
              {page}
            </span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/diktat"
            aria-label="Diktat öffnen"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-paper/25 text-paper transition-colors hover:bg-paper/10"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link
            href="/menue"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-terracotta font-serif text-sm font-semibold text-white"
            aria-label="Mehr-Bereich öffnen"
          >
            GA
          </Link>
        </div>
      </div>

      <div className="hidden items-center justify-between gap-4 px-8 py-4 lg:flex">
        <p className="text-xs text-muted">
          Übersicht / <strong className="font-semibold text-ink">{page}</strong>
        </p>
        <div className="flex items-center gap-2">
          <Link
            href="/diktat"
            aria-label="Diktat öffnen"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-forest transition-colors hover:bg-paper"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
          </Link>
          <span
            className="inline-flex rounded-full border border-line bg-white px-3 py-2 text-xs text-muted"
            suppressHydrationWarning
          >
            {date}
          </span>
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta font-serif text-sm font-semibold text-white"
            aria-label="Profil"
          >
            GA
          </span>
        </div>
      </div>
    </header>
  );
}
