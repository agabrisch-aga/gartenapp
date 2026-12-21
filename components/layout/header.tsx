"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mic } from "lucide-react";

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
    <header className="border-b border-line bg-white/80 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-muted">
          Übersicht / <strong className="font-semibold text-ink">{page}</strong>
        </p>
        <div className="flex items-center gap-2">
          <Link
            href="/diktat"
            aria-label="Diktat öffnen"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-forest transition-colors hover:bg-paper"
          >
            <Mic className="h-4 w-4" />
          </Link>
          <span
            className="hidden rounded-full border border-line bg-white px-3 py-2 text-xs text-muted sm:inline-flex"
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
