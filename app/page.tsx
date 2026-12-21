import Link from "next/link";
import { BookOpen, Bell, Sprout } from "lucide-react";

const sections = [
  {
    href: "/beete",
    title: "Beete & Pflanzen",
    description: "Beete anlegen und Pflanzen ihrem Beet zuordnen.",
    icon: Sprout,
  },
  {
    href: "/tagebuch",
    title: "Pflanz-Tagebuch",
    description: "Notizen und Pflanzaktionen festhalten.",
    icon: BookOpen,
  },
  {
    href: "/erinnerungen",
    title: "Erinnerungen",
    description: "Gießen, Düngen und Pflege rechtzeitig planen.",
    icon: Bell,
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">Dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">
          Der Startpunkt für die Verwaltung deines Gartens.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.href}
              href={section.href}
              className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm transition hover:border-emerald-600/40 hover:shadow"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold text-emerald-950">{section.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{section.description}</p>
            </Link>
          );
        })}
      </div>
      <section className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/60 p-5">
        <h3 className="font-semibold text-emerald-950">MVP-Grundgerüst</h3>
        <p className="mt-1 text-sm text-emerald-900/70">
          Dashboard, Beete & Pflanzen, Pflanz-Tagebuch und Erinnerungen werden als erstes umgesetzt.
        </p>
      </section>
    </div>
  );
}
