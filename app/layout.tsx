import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import { AuthGate } from "@/components/providers/auth-gate";
import { AuthProvider } from "@/components/providers/auth-provider";
import { AIKeyProvider } from "@/components/providers/ai-key-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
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
  themeColor: "#103B32",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="de" className={`${inter.variable} ${sourceSerif.variable}`}>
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
