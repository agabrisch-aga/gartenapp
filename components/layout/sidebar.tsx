"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookMarked, BookOpen, Bell, Carrot, CloudSun, FileUp, Images, LayoutDashboard, Mic, Package, Sparkles, Sprout } from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/beete", label: "Beete & Pflanzen", icon: Sprout },
  { href: "/ernte", label: "Ernte", icon: Carrot },
  { href: "/wetter", label: "Wetter", icon: CloudSun },
  { href: "/statistik", label: "Statistik", icon: BarChart3 },
  { href: "/analyse", label: "KI-Analyse", icon: Sparkles },
  { href: "/diktat", label: "Diktat", icon: Mic },
  { href: "/photos", label: "Photo-Journal", icon: Images },
  { href: "/bibliothek", label: "Bibliothek", icon: BookMarked },
  { href: "/tagebuch", label: "Tagebuch", icon: BookOpen },
  { href: "/samen", label: "Saatgut", icon: Package },
  { href: "/erinnerungen", label: "Erinnerungen", icon: Bell },
  { href: "/import", label: "Plan-Import", icon: FileUp },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden bg-forest text-paper lg:min-h-screen lg:flex lg:w-64 lg:shrink-0 lg:flex-col">
      <div className="flex items-center gap-3 px-6 py-7">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-paper/35 text-gold">
          <Sprout className="h-5 w-5" />
        </span>
        <div>
          <p className="font-serif text-xl font-semibold tracking-wide">GARTEN.</p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-sage">Dein persönlicher Garten</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1 px-4" aria-label="Hauptnavigation">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">
          Dein Garten
        </p>
        {links.map((link) => {
          const active = pathname === link.href;
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-paper text-forest"
                  : "text-sage hover:bg-paper/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="m-4 rounded-2xl border border-paper/20 bg-paper/5 p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">
          Saisonfortschritt
        </p>
        <p className="mt-2 font-serif text-xl">Frühjahr · Woche 12</p>
        <p className="mt-1 text-xs text-sage">Die ersten Beete sind bereit.</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-paper/15">
          <div className="h-full w-[62%] rounded-full bg-gold" />
        </div>
      </div>
    </aside>
  );
}
