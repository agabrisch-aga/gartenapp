"use client";

import { usePathname, useRouter } from "next/navigation";
import { Sprout } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PwaManager } from "@/components/layout/pwa-manager";
import { Sidebar } from "@/components/layout/sidebar";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";

function LoadingScreen({ label = "Garten wird geladen …" }: { label?: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper p-6 text-forest">
      <div role="status" className="flex items-center gap-3 text-sm font-medium">
        <Sprout className="h-6 w-6 animate-pulse text-terracotta" aria-hidden="true" />
        {label}
      </div>
    </main>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, error, refresh } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const publicPage = pathname === "/login" || pathname === "/register";

  useEffect(() => {
    if (loading || error) {
      return;
    }
    if (!user && !publicPage) {
      router.replace("/login");
    } else if (user && publicPage) {
      router.replace("/");
    }
  }, [user, loading, error, publicPage, router]);

  if (loading) {
    return <LoadingScreen />;
  }
  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper p-6">
        <div className="w-full max-w-md rounded-[20px] border border-line bg-white p-6 text-center shadow-[0_8px_26px_rgba(23,63,53,0.04)]">
          <h1 className="font-sans text-2xl font-semibold text-forest">Verbindung fehlgeschlagen</h1>
          <p role="alert" className="mt-3 text-sm text-muted">{error}</p>
          <Button className="mt-5" onClick={() => void refresh()}>Erneut versuchen</Button>
        </div>
      </main>
    );
  }
  if (!user) {
    return publicPage ? children : <LoadingScreen label="Anmeldung wird geöffnet …" />;
  }
  if (publicPage) {
    return <LoadingScreen label="Garten wird geöffnet …" />;
  }

  return (
    <>
      <div className="min-h-screen min-[1200px]:flex">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <Header />
          <PwaManager />
          <main className="app-main p-theme-app sm:p-theme-app-desktop min-[1200px]:px-theme-gutter min-[1200px]:py-theme-app-wide">{children}</main>
        </div>
      </div>
      <MobileNav />
    </>
  );
}
