"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Bell, Carrot, LayoutDashboard, Sparkles, Sprout } from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/beete", label: "Beete & Pflanzen", icon: Sprout },
  { href: "/ernte", label: "Ernte", icon: Carrot },
  { href: "/statistik", label: "Statistik", icon: BarChart3 },
  { href: "/analyse", label: "KI-Analyse", icon: Sparkles },
  { href: "/tagebuch", label: "Tagebuch", icon: BookOpen },
  { href: "/erinnerungen", label: "Erinnerungen", icon: Bell },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-b border-emerald-900/10 bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="flex items-center gap-2 px-4 py-4 md:px-6 md:py-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Sprout className="h-5 w-5" />
        </span>
        <div>
          <p className="font-semibold text-emerald-950">Garten-App</p>
          <p className="text-xs text-emerald-700">Dein Garten im Blick</p>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-3">
        {links.map((link) => {
          const active = pathname === link.href;
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-emerald-100 text-emerald-900"
                  : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
