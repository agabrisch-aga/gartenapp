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
      className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 hidden grid-cols-5 max-[767px]:grid gap-1 border-t border-line bg-white/95 px-2 pt-2 shadow-[0_-4px_16px_rgba(32,48,43,0.08)] backdrop-blur"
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
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors ${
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
