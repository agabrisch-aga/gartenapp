"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, Sprout } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/beete", label: "Beete & Pflanzen", icon: Sprout },
  { href: "/erinnerungen", label: "Erinnerungen", icon: Bell },
  { href: "/ernte", label: "Kalender", icon: CalendarDays },
  { href: "/menue", label: "Mehr", icon: Menu },
];

const primaryPaths = new Set(links.slice(0, -1).map((link) => link.href));
const storageKey = "garten-sidebar-collapsed";

export function Sidebar() {
  const pathname = usePathname();
  const secondaryPath = !primaryPaths.has(pathname);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        setCollapsed(window.localStorage.getItem(storageKey) === "true");
      } catch {
        setCollapsed(false);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(storageKey, String(next));
    } catch {
      return;
    }
  }

  return (
    <aside id="gartennavigation" className={cn(
      "sidebar hidden bg-forest text-paper transition-[width] duration-200 min-[1200px]:sticky min-[1200px]:top-0 min-[1200px]:flex min-[1200px]:h-screen min-[1200px]:shrink-0 min-[1200px]:flex-col min-[1200px]:overflow-y-auto",
      collapsed ? "min-[1200px]:w-20" : "min-[1200px]:w-60",
    )}>
      <div className={cn("flex items-center py-5", collapsed ? "flex-col gap-3 px-3" : "gap-2 px-3")}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-paper/35 text-gold">
          <Sprout className="h-5 w-5" aria-hidden="true" />
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-xl font-semibold tracking-wide">GARTEN.</p>
            <p className="truncate text-[10px] uppercase tracking-[0.14em] text-sage">Dein persönlicher Garten</p>
          </div>
        )}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
          aria-controls="gartennavigation"
          aria-label={collapsed ? "Navigation ausklappen" : "Navigation einklappen"}
          title={collapsed ? "Navigation ausklappen" : "Navigation einklappen"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-paper/25 text-sage transition-colors hover:bg-paper/10 hover:text-white"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      <nav id="hauptnavigation" className={cn("flex flex-col gap-1", collapsed ? "px-3" : "px-4")} aria-label="Hauptnavigation">
        {!collapsed && <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">Dein Garten</p>}
        {links.map((link) => {
          const active = link.href === "/menue" ? secondaryPath : pathname === link.href;
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? link.label : undefined}
              title={collapsed ? link.label : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center rounded-[10px] text-sm font-medium transition-colors",
                collapsed ? "justify-center px-2" : "gap-3 px-3 py-2.5",
                active ? "bg-paper text-forest" : "text-sage hover:bg-paper/10 hover:text-white",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.7} aria-hidden="true" />
              {!collapsed && <span className="truncate">{link.label}</span>}
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="sidebar-decor pointer-events-none mt-auto px-6 pb-6 pt-10 text-gold" aria-hidden="true">
          <svg viewBox="0 0 180 150" fill="none" className="w-full max-w-44 opacity-70">
            <path d="M22 142C70 112 56 70 112 48C145 34 148 18 140 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M62 104C38 102 30 88 34 74C52 76 64 86 62 104Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M75 82C93 65 111 67 120 78C107 93 89 95 75 82Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M105 49C87 35 90 20 100 12C115 23 118 37 105 49Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="48" cy="118" r="5" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="58" cy="126" r="5" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="43" cy="132" r="5" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </div>
      )}
    </aside>
  );
}
