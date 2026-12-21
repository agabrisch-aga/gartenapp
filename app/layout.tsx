import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { AIKeyProvider } from "@/components/providers/ai-key-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: "Garten-App",
  description: "Beete, Pflanzen, Ernten, Tagebuch und KI-Analyse für deinen Garten.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="de" className={`${inter.variable} ${fraunces.variable}`}>
      <body>
        <AIKeyProvider>
          <div className="min-h-screen lg:flex">
            <Sidebar />
            <div className="min-w-0 flex-1">
              <Header />
              <main className="p-4 sm:p-6 lg:p-8">{children}</main>
            </div>
          </div>
        </AIKeyProvider>
      </body>
    </html>
  );
}
