"use client";

import Link from "next/link";
import { ChevronRight, Cookie } from "lucide-react";
import { useLang } from "./LanguageProvider";

export function Footer() {
  const { t } = useLang();

  const colLeft = [
    { href: "/app", label: t("Registrierung / Melden", "Report Vehicle") },
    { href: "/faq", label: "FAQ" },
    { href: "/ratgeber", label: t("Ratgeber", "Legal Guide") },
    { href: "/b2b", label: t("Für Hausverwaltungen", "For Property Managers") },
    {
      href: "/abgeschleppt",
      label: t(
        "Auto abgeschleppt? / Widerspruch",
        "Car Towed? / Objection Portal"
      ),
    },
  ];

  const colRight = [
    { href: "/impressum", label: t("Impressum", "Legal Notice (Impressum)") },
    { href: "/datenschutz", label: t("Datenschutz", "Privacy Policy (GDPR)") },
    { href: "/barrierefreiheit", label: t("Barrierefreiheit", "Accessibility") },
    { href: "/widerrufsrecht", label: t("Widerrufsrecht", "Right of Withdrawal") },
    { href: "/agb", label: t("AGB & Preistabelle", "Terms & Pricing (AGB)") },
  ];

  return (
    <footer className="mt-auto border-t border-slate-800 bg-slate-950 py-10 text-sm text-slate-400">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-3 sm:px-6">
        <div>
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/sos-abschlepp-icon.png"
              alt="SoS Abschlepp"
              className="h-9 w-9 rounded-lg border border-amber-500/30 object-cover"
            />
            <p className="font-bold text-white">
              SoS <span className="text-amber-400">ABSCHLEPP</span>
            </p>
          </div>
          <p className="mt-2 leading-relaxed">
            Herzbergstraße 84, 10365 Berlin
            <br />
            Tel: +381 64 121 1193 (24/7)
            <br />
            E-Mail: jovantrebaljevac@gmail.com
          </p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("pw:open-cookie-settings"))}
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-400"
          >
            <Cookie className="h-3.5 w-3.5" />
            {t("Cookie-Einstellungen ändern", "Change cookie settings")}
          </button>
        </div>

        <div className="space-y-2">
          {colLeft.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-1.5 text-slate-300 hover:text-amber-400"
            >
              <ChevronRight className="h-3.5 w-3.5 text-amber-400" />
              {item.label}
            </Link>
          ))}
        </div>

        <div className="space-y-2">
          {colRight.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-1.5 text-slate-300 hover:text-amber-400"
            >
              <ChevronRight className="h-3.5 w-3.5 text-amber-400" />
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
