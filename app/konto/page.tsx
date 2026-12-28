"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { ApiKeySettings } from "@/components/garden/api-key-settings";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";

export default function AccountPage() {
  const { user, garden, logout } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    setLoading(true);
    setError(null);
    try {
      await logout();
      router.replace("/login");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Abmeldung ist fehlgeschlagen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-theme-section-desktop">
      <PageHeader eyebrow="Persönlicher Bereich" title="Konto" description="Verwalte deine Zugangsdaten und KI-Einstellungen." />
      <Panel>
        <h2 className="font-sans text-2xl font-semibold text-forest">Dein Gartenbereich</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Anzeigename</dt>
            <dd className="mt-1 font-medium text-ink">{user?.displayName}</dd>
          </div>
          <div>
            <dt className="text-muted">E-Mail-Adresse</dt>
            <dd className="mt-1 break-words font-medium text-ink">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-muted">Garten</dt>
            <dd className="mt-1 font-medium text-ink">{garden?.name}</dd>
          </div>
        </dl>
        <div className="mt-6 border-t border-line pt-5">
          <Button variant="secondary" onClick={() => void handleLogout()} disabled={loading}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {loading ? "Melde ab …" : "Abmelden"}
          </Button>
          {error && <p role="alert" className="mt-3 text-sm text-terracotta">{error}</p>}
        </div>
      </Panel>
      <Panel>
        <ThemeSwitcher />
      </Panel>
      <Panel>
        <h2 className="mb-5 font-sans text-2xl font-semibold text-forest">Mistral-API-Key</h2>
        <ApiKeySettings />
      </Panel>
    </div>
  );
}
