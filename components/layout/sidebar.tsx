"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Carrot, LayoutDashboard, Menu, Sprout } from "lucide-react";
import { SeasonCard } from "@/components/garden/season-card";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/beete", label: "Beete & Pflanzen", icon: Sprout },
  { href: "/erinnerungen", label: "Erinnerungen", icon: Bell },
  { href: "/ernte", label: "Ernte", icon: Carrot },
  { href: "/menue", label: "Mehr", icon: Menu },
];

const primaryPaths = new Set(links.slice(0, -1).map((link) => link.href));

export function Sidebar() {
  const pathname = usePathname();
  const secondaryPath = !primaryPaths.has(pathname);

  return (
    <aside className="hidden bg-forest text-paper lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:overflow-y-auto">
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
          const active = link.href === "/menue"
            ? secondaryPath
            : pathname === link.href;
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

      <SeasonCard compact className="m-4 shrink-0" />
    </aside>
  );
}
