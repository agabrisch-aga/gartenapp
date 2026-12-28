import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { AuthGate } from "@/components/providers/auth-gate";
import { AuthProvider } from "@/components/providers/auth-provider";
import { AIKeyProvider } from "@/components/providers/ai-key-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "garten. | Dein persönlicher Garten",
  description: "Beete, Pflanzen, Ernten, Tagebuch und KI-Analyse für deinen Garten.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "garten.",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#173F35",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="de" className={inter.variable} data-theme="klar">
      <body>
        <ThemeProvider>
          <AuthProvider>
            <AIKeyProvider>
              <AuthGate>{children}</AuthGate>
            </AIKeyProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
