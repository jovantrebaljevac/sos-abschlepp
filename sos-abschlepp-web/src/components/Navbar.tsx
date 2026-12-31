"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldAlert, X } from "lucide-react";
import { useState } from "react";
import { useLang } from "./LanguageProvider";

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/b2b", label: t("Für Hausverwaltungen", "For Property Managers") },
    { href: "/abgeschleppt", label: t("Auto abgeschleppt?", "Car Towed?") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sos-abschlepp-icon.png"
            alt="SOS Abschlepp Logo"
            className="h-10 w-10 rounded-xl border border-amber-500/40 object-cover"
          />
          <span className="text-base font-extrabold tracking-tight text-white">
            SOS <span className="text-amber-400">ABSCHLEPP</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {links.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-slate-800 text-white"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/app"
            className="ml-1 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <ShieldAlert className="h-4 w-4" />
            {t("Jetzt melden (0 €)", "Report now (€0)")}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLang("de")}
              className={`rounded-md px-2 py-1 ${
                lang === "de"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              DE
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-2 py-1 ${
                lang === "en"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-slate-800 p-2 text-slate-300 md:hidden"
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-2 border-t border-slate-800 bg-slate-950 px-4 py-3 md:hidden">
          <Link
            href="/app"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950"
          >
            <ShieldAlert className="h-4 w-4" />
            {t("Falschparker jetzt melden (0 €)", "Report vehicle now (€0)")}
          </Link>
          <div className="grid grid-cols-2 gap-2">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-center text-xs font-medium text-slate-200"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
