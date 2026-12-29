"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  FileSignature,
  Search,
  Truck,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

export default function HomePage() {
  const { t } = useLang();

  return (
    <div>
      {/* Ultra-clear Hero */}
      <section className="border-b border-slate-800/80 bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.14),_transparent_60%)] py-12 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sos-abschlepp-logo.jpg"
            alt="SoS Abschlepp Berlin 24/7"
            className="mx-auto mb-6 h-36 w-auto rounded-2xl border border-amber-500/35 bg-black object-contain shadow-xl shadow-amber-500/10 sm:h-48"
          />

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {t(
              "Berlin 24/7 • Eigene Abschleppwagen • 0 € für Sie",
              "Berlin 24/7 • Own Tow Fleet • €0 Cost for You"
            )}
          </span>

          <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {t(
              "Parkplatz in Berlin blockiert?",
              "Parking Space in Berlin Blocked?"
            )}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300 sm:text-xl">
            {t(
              "Foto machen, kurz unterschreiben – unser eigener Abschleppwagen kommt sofort. Für Sie komplett kostenlos.",
              "Take a photo, sign digitally — our own tow truck dispatches immediately. Completely free of charge for you."
            )}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/app"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-8 py-4 text-base font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 sm:w-auto"
            >
              {t("Falschparker jetzt melden", "Report Vehicle Now")}
              <ArrowRight className="h-5 w-5" />
            </Link>

            <Link
              href="/b2b"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 px-6 py-4 text-sm font-semibold text-white transition hover:border-slate-500 sm:w-auto"
            >
              <Building2 className="h-4 w-4 text-amber-400" />
              {t("Für Hausverwaltungen", "For Property Managers")}
            </Link>
          </div>

          <div className="mt-5">
            <Link
              href="/abgeschleppt"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-amber-400"
            >
              <Search className="h-4 w-4" />
              {t(
                "Auto abgeschleppt? Hier Kennzeichen prüfen →",
                "Car towed? Check details & yard contact here →"
              )}
            </Link>
          </div>
        </div>
      </section>

      {/* 3 Simple Steps */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
          {t("In 3 Schritten erledigt", "Done in 3 Simple Steps")}
        </h2>

        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Camera className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-white">
              {t("1. Foto & Kennzeichen", "1. Photo & License Plate")}
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              {t(
                "Fremdes Auto fotografieren und Kennzeichen kurz eingeben.",
                "Photograph the unauthorized car and enter the license plate."
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <FileSignature className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-white">
              {t("2. Kurz unterschreiben", "2. Quick Signature")}
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              {t(
                "Sie zahlen 0 € – wir holen das Geld direkt vom Falschparker.",
                "You pay €0 — we collect all fees directly from the offender."
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Truck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-white">
              {t("3. Wir schleppen ab", "3. We Tow Immediately")}
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              {t(
                "Unser Berliner LKW rückt sofort aus und meldet der Polizei.",
                "Our Berlin truck dispatches right away and notifies Berlin Police."
              )}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/40 px-5 py-4 text-sm text-slate-300 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-6 sm:px-6">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {t("Auch bei Leerfahrt 0 € Kosten", "€0 cost even on empty runs")}
          </span>
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {t("Ganz Berlin abgedeckt (24/7)", "All of Berlin covered 24/7")}
          </span>
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {t("Kein App-Download nötig", "No app download required")}
          </span>
        </div>
      </section>
    </div>
  );
}
