import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { AuthGate } from "@/components/providers/auth-gate";
import { AuthProvider } from "@/components/providers/auth-provider";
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
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "Garten-App",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#173f35",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="de" className={`${inter.variable} ${fraunces.variable}`}>
      <body>
        <AuthProvider>
          <AIKeyProvider>
            <AuthGate>{children}</AuthGate>
          </AIKeyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
