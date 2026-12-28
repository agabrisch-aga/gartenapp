"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CheckSquare2, LayoutDashboard, Menu, Sprout } from "lucide-react";

const links = [
  { href: "/", label: "Heute", icon: LayoutDashboard },
  { href: "/beete", label: "Beete", icon: Sprout },
  { href: "/erinnerungen", label: "Aufgaben", icon: CheckSquare2 },
  { href: "/ernte", label: "Kalender", icon: CalendarDays },
  { href: "/menue", label: "Mehr", icon: Menu },
];

const primaryPaths = new Set(links.slice(0, -1).map((link) => link.href));

export function MobileNav() {
  const pathname = usePathname();
  const secondaryPath = !primaryPaths.has(pathname);

  return (
    <nav
      className="fixed inset-x-3 z-40 hidden grid-cols-5 gap-1 rounded-panel border border-line bg-white/95 p-1.5 shadow-[0_12px_35px_rgba(23,63,53,0.18)] backdrop-blur max-[767px]:grid"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      aria-label="Mobile Hauptnavigation"
    >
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
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-control px-0.5 py-1.5 text-[9px] font-semibold transition-colors ${
              active
                ? "bg-sage-light text-forest"
                : "text-muted hover:bg-paper hover:text-forest"
            }`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
