"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CloudSun, LogOut, Menu, Mic, Sprout } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";

const pageLabels: Record<string, string> = {
  "/": "Übersicht",
  "/beete": "Beete & Pflanzen",
  "/bibliothek": "Bibliothek",
  "/fahrplan": "Beet-Fahrplan",
  "/ernte": "Gartenkalender",
  "/wetter": "Wetter",
  "/statistik": "Statistik",
  "/analyse": "KI-Analyse",
  "/diktat": "Diktat",
  "/photos": "Photo-Journal",
  "/tagebuch": "Tagebuch",
  "/samen": "Saatgut",
  "/erinnerungen": "Aufgaben",
  "/import": "Gartenplan importieren",
  "/backup": "Backup & Export",
  "/menue": "Mehr",
  "/konto": "Konto",
};

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const page = pageLabels[pathname] ?? "Mein Garten";
  const date = new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const initials = user?.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "GA";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } catch {
      router.replace("/konto");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="border-b border-line bg-white/80 text-ink backdrop-blur">
      <div className="mobile-header flex min-h-header items-center justify-between gap-3 px-theme-app pb-3 text-ink min-[1200px]:hidden">
        <Link href="/" className="flex min-h-11 min-w-0 items-center gap-3 rounded-control" aria-label="garten. Übersicht">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-forest text-gold">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-xl font-bold tracking-[-0.03em] text-forest">garten.</span>
            <span className="mt-0.5 block truncate text-[10px] uppercase tracking-[0.14em] text-muted">{page}</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/diktat" aria-label="Diktat öffnen" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-forest transition-colors hover:bg-paper">
            <Mic className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link href="/menue" aria-label="Menü öffnen" className="hidden h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-forest transition-colors hover:bg-paper min-[768px]:flex min-[1200px]:hidden">
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link href="/konto" className="flex h-11 w-11 items-center justify-center rounded-full bg-forest font-sans text-sm font-semibold text-white min-[768px]:hidden" aria-label="Konto öffnen">
            {initials}
          </Link>
        </div>
      </div>

      <div className="hidden min-h-header items-center justify-between gap-4 px-theme-gutter min-[1200px]:flex">
        <div className="flex min-w-0 items-center gap-4 text-xs text-muted">
          <time suppressHydrationWarning>{date}</time>
          <span className="h-4 w-px bg-line" aria-hidden="true" />
          <strong className="truncate font-semibold text-forest">{page}</strong>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/wetter" aria-label="Wetter ansehen" title="Wetter ansehen" className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-forest transition-colors hover:bg-paper">
            <CloudSun className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/diktat" aria-label="Diktat öffnen" title="Diktat öffnen" className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-forest transition-colors hover:bg-paper">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/konto" className="flex h-11 items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-xs font-medium text-forest transition-colors hover:bg-paper" aria-label="Konto öffnen">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest font-sans text-xs font-semibold text-white">{initials}</span>
            <span className="max-w-32 truncate">{user?.displayName}</span>
          </Link>
          <button type="button" onClick={() => void handleLogout()} disabled={loggingOut} className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-muted transition-colors hover:bg-paper hover:text-forest disabled:opacity-50" aria-label="Abmelden" title="Abmelden">
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
