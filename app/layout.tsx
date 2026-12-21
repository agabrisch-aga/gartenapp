import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Garten-App",
  description: "Beete, Pflanzen, Tagebuch und Erinnerungen für deinen Garten.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="de">
      <body>
        <div className="min-h-screen md:flex">
          <Sidebar />
          <div className="min-w-0 flex-1">
            <Header />
            <main className="p-4 md:p-8">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
