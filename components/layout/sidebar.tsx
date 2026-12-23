"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, LayoutDashboard, Menu, Sprout } from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/beete", label: "Beete & Pflanzen", icon: Sprout },
  { href: "/erinnerungen", label: "Erinnerungen", icon: Bell },
  { href: "/ernte", label: "Kalender", icon: CalendarDays },
  { href: "/menue", label: "Mehr", icon: Menu },
];

const primaryPaths = new Set(links.slice(0, -1).map((link) => link.href));

export function Sidebar() {
  const pathname = usePathname();
  const secondaryPath = !primaryPaths.has(pathname);

  return (
    <aside className="sidebar hidden bg-forest text-paper min-[1200px]:sticky min-[1200px]:top-0 min-[1200px]:flex min-[1200px]:h-screen min-[1200px]:w-60 min-[1200px]:shrink-0 min-[1200px]:flex-col min-[1200px]:overflow-y-auto">
      <div className="flex items-center gap-3 px-6 py-7">
        <span className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-paper/35 text-gold">
          <Sprout className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-serif text-xl font-semibold tracking-wide">GARTEN.</p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-sage">Dein persönlicher Garten</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1 px-4" aria-label="Hauptnavigation">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">Dein Garten</p>
        {links.map((link) => {
          const active = link.href === "/menue" ? secondaryPath : pathname === link.href;
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "bg-paper text-forest" : "text-sage hover:bg-paper/10 hover:text-white"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-decor pointer-events-none mt-auto px-6 pb-6 pt-10 text-gold" aria-hidden="true">
        <svg viewBox="0 0 180 150" fill="none" className="w-full max-w-44 opacity-70">
          <path d="M22 142C70 112 56 70 112 48C145 34 148 18 140 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M62 104C38 102 30 88 34 74C52 76 64 86 62 104Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M75 82C93 65 111 67 120 78C107 93 89 95 75 82Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M105 49C87 35 90 20 100 12C115 23 118 37 105 49Z" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="48" cy="118" r="5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="58" cy="126" r="5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="43" cy="132" r="5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>
    </aside>
  );
}
