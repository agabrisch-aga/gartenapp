"use client";

import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

export function PwaManager() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const updateStatus = () => setOnline(navigator.onLine);
    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (online) {
    return null;
  }

  return (
    <div role="status" className="flex items-center gap-2 border-b border-gold/30 bg-gold/15 px-4 py-2 text-xs text-forest sm:px-6 lg:px-8">
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        <strong className="font-semibold">Du bist offline.</strong> Konten und Gartendaten werden aus Datenschutzgründen nicht offline zwischengespeichert. Bitte stelle die Verbindung wieder her.
      </span>
    </div>
  );
}
