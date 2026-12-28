"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpen, CalendarDays, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, Sprout } from "lucide-react";
import { useEffect, useState } from "react";
import { SeasonCard } from "@/components/garden/season-card";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Übersicht", icon: LayoutDashboard },
  { href: "/beete", label: "Beete & Pflanzen", icon: Sprout },
  { href: "/erinnerungen", label: "Aufgaben", icon: Bell },
  { href: "/ernte", label: "Kalender", icon: CalendarDays },
  { href: "/tagebuch", label: "Tagebuch", icon: BookOpen },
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
      "sidebar hidden border-r border-line bg-white text-ink transition-[width] duration-200 min-[1200px]:sticky min-[1200px]:top-0 min-[1200px]:flex min-[1200px]:h-screen min-[1200px]:shrink-0 min-[1200px]:flex-col min-[1200px]:overflow-y-auto",
      collapsed ? "min-[1200px]:w-20" : "min-[1200px]:w-sidebar",
    )}>
      <div className={cn("flex items-center py-6", collapsed ? "flex-col gap-3 px-3" : "gap-2 px-4")}>
        <Link href="/" className={cn("flex min-w-0 items-center gap-3 rounded-control px-2 py-1", collapsed ? "flex-none" : "flex-1")} aria-label="garten. Übersicht">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-forest text-gold">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[17px] font-bold tracking-[-0.03em] text-forest">garten.</span>
              <span className="mt-0.5 block truncate text-[9px] font-medium uppercase tracking-[0.12em] text-muted">Dein Garten</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
          aria-controls="gartennavigation"
          aria-label={collapsed ? "Navigation ausklappen" : "Navigation einklappen"}
          title={collapsed ? "Navigation ausklappen" : "Navigation einklappen"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-muted transition-colors hover:bg-paper hover:text-forest"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      <nav id="hauptnavigation" className={cn("flex flex-col gap-1.5", collapsed ? "px-3" : "px-4")} aria-label="Hauptnavigation">
        {!collapsed && <p className="mb-2 mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Dein Garten</p>}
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
                "flex min-h-11 shrink-0 items-center rounded-control text-[13px] font-semibold transition-colors",
                collapsed ? "justify-center px-2" : "gap-3 px-3 py-theme-control-y",
                active ? "bg-sage-light text-forest" : "text-muted hover:bg-paper hover:text-forest",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
              {!collapsed && <span className="truncate">{link.label}</span>}
            </Link>
          );
        })}
      </nav>

      {collapsed ? (
        <Link href="/#saison" className="sidebar-decor mx-auto mb-5 mt-auto flex h-11 w-11 items-center justify-center rounded-control bg-sage-light text-forest" aria-label="Saison und Gartentipps" title="Saison und Gartentipps">
          <Sprout className="h-5 w-5" aria-hidden="true" />
        </Link>
      ) : (
        <SeasonCard compact className="sidebar-decor mx-4 mb-5 mt-auto" />
      )}
    </aside>
  );
}
