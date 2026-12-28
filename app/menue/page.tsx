import Link from "next/link";
import {
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarDays,
  CloudSun,
  DatabaseBackup,
  FileUp,
  Images,
  Mic,
  Package,
  Sparkles,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";

const links = [
  { href: "/konto", label: "Konto", description: "Profil, Abmeldung und API-Key", icon: UserRound },
  { href: "/import", label: "Plan-Import", description: "KI-Gartenplan übernehmen", icon: FileUp },
  { href: "/backup", label: "Backup & Export", description: "Gartendaten sichern und wiederherstellen", icon: DatabaseBackup },
  { href: "/wetter", label: "Wetter", description: "Prognose und Gieß-Empfehlungen", icon: CloudSun },
  { href: "/analyse", label: "KI-Analyse", description: "Pflanzenbilder auswerten", icon: Sparkles },
  { href: "/photos", label: "Photo-Journal", description: "Fotos und Notizen", icon: Images },
  { href: "/tagebuch", label: "Tagebuch", description: "Beobachtungen festhalten", icon: BookOpen },
  { href: "/samen", label: "Saatgut", description: "Bestände und Lagerorte", icon: Package },
  { href: "/bibliothek", label: "Bibliothek", description: "Wissen zu deinen Pflanzen", icon: BookMarked },
  { href: "/fahrplan", label: "Beet-Fahrplan", description: "Saison als druckbares A2-Poster", icon: CalendarDays },
  { href: "/statistik", label: "Statistik", description: "Ernten und Regenwasser", icon: BarChart3 },
  { href: "/diktat", label: "Diktat", description: "Notizen per Sprache erfassen", icon: Mic },
];

export default function MorePage() {
  return (
    <div className="flex flex-col gap-theme-section-desktop">
      <PageHeader
        eyebrow="Dein gesamter Garten"
        title="Mehr"
        description="Alle weiteren Bereiche deiner Garten-App an einem Ort."
      />
      <Panel>
        <ThemeSwitcher />
      </Panel>
      <nav
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        aria-label="Weitere Bereiche"
      >
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className="group flex min-h-36 min-w-0 flex-col justify-between gap-4 rounded-panel border border-line bg-white p-theme-app shadow-sm transition-colors hover:border-forest/30 hover:bg-sage-light/40"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-control bg-sage-light text-forest transition-colors group-hover:bg-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block break-words font-semibold text-forest">{link.label}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">
                  {link.description}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
