import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://sos-abschlepp.de";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "SoS Abschlepp — Privates Abschleppen & Parkraum-Management Berlin",
  description:
    "Falschparker auf Privatgrund in Berlin 24/7 kostenlos über unsere eigene Abschleppflotte entfernen lassen. Für Eigentümer, Mieter & Hausverwaltungen.",
  openGraph: {
    type: "website",
    locale: "de_DE",
    siteName: "SoS Abschlepp Berlin",
    title: "SoS Abschlepp — Falschparker in Berlin sofort abschleppen (0 €)",
    description:
      "Parkplatz in Berlin blockiert? Foto machen, digital unterschreiben – unser Abschleppwagen kommt sofort (24/7, 0 € für Berechtigte).",
    images: [
      {
        url: "/sos-abschlepp-logo.jpg",
        width: 960,
        height: 640,
        alt: "SoS Abschlepp Berlin 24/7 Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SoS Abschlepp Berlin — 24/7 Falschparker-Service (0 €)",
    description:
      "Falschparker auf Privatgrund in Berlin in 60 Sekunden melden. 0 € Kostenrisiko durch Abtretung (§ 398 BGB).",
    images: ["/sos-abschlepp-logo.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="de"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden bg-[#060913] text-slate-100">
        <LanguageProvider>
          <Suspense fallback={<div className="h-16 border-b border-slate-800 bg-slate-950" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 overflow-x-hidden">{children}</main>
          <Footer />
          <CookieConsentBanner />
        </LanguageProvider>
      </body>
    </html>
  );
}
