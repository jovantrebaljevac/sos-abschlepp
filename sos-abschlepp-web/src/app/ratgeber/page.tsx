"use client";

import Link from "next/link";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

const GUIDES = [
  {
    titleDe: "1. Privatparkplatz in Berlin richtig beschildern",
    titleEn: "1. Proper Signage for Private Parking in Berlin",
    bodyDe:
      "Damit Abschleppkosten rechtssicher vom Falschparker verlangt werden können, muss für jeden Fahrer auf den ersten Blick klar sein, dass es sich um Privatgrund handelt. Empfohlen wird ein gut sichtbares Schild an der Einfahrt bzw. am Stellplatz mit dem Hinweis: „Privatparkplatz – Widerrechtlich parkende Fahrzeuge werden kostenpflichtig abgeschleppt“.",
    bodyEn:
      "To enforce towing cost claims cleanly against unauthorized drivers, it must be immediately obvious to any driver that the area is private property. We recommend a clearly visible sign at the entrance or parking spot reading: “Privatparkplatz – Widerrechtlich parkende Fahrzeuge werden kostenpflichtig abgeschleppt”.",
  },
  {
    titleDe: "2. Rechtsgrundlage: Verbotene Eigenmacht (§ 858, § 859 BGB)",
    titleEn: "2. Legal Basis in Germany (§§ 858, 859 BGB)",
    bodyDe:
      "Wer ohne Erlaubnis auf einem fremden Privatparkplatz oder vor einer Hofeinfahrt parkt, begeht eine sogenannte Besitzstörung (verbotene Eigenmacht). Der Besitzer oder Mieter darf dieses Fahrzeug im Rahmen der gesetzlichen Selbsthilfe sofort entfernen lassen – auch ohne vorherige lange Wartezeit.",
    bodyEn:
      "Parking without permission on someone else's private parking space or blocking a courtyard driveway constitutes unlawful interference with possession (verbotene Eigenmacht). Under German civil self-help law, the owner or tenant may have the vehicle removed immediately without waiting periods.",
  },
  {
    titleDe: "3. Beweisfotos & Abtretung: Worauf achten?",
    titleEn: "3. Evidence Photos & Claim Assignment: Key Tips",
    bodyDe:
      "Fotografieren Sie das Fahrzeug immer so, dass Kennzeichen, Fahrzeugposition und idealerweise das Hinweisschild oder die blockierte Zufahrt eindeutig sichtbar sind. Mit der digitalen Abtretung (§ 398 BGB) in unserer App geben Sie das Kostenrisiko vollständig an uns ab.",
    bodyEn:
      "Always photograph the vehicle so that the license plate, exact position, and ideally the private parking sign or blocked driveway are clearly visible. With the digital claim assignment (§ 398 BGB) in our app, you transfer the entire financial risk to us.",
  },
];

export default function RatgeberPage() {
  const { lang, t } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
          <BookOpen className="h-3.5 w-3.5" />
          {t("Ratgeber • Berlin", "Legal & Parking Guide • Berlin")}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-white">
          {t(
            "Parkplatz-Ratgeber für Berlin",
            "Private Parking Legal Guide for Berlin"
          )}
        </h1>
      </div>

      <div className="space-y-5">
        {GUIDES.map((g) => (
          <article
            key={g.titleDe}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              {lang === "de" ? g.titleDe : g.titleEn}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {lang === "de" ? g.bodyDe : g.bodyEn}
            </p>
          </article>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/app"
          className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          {t("Falschparker jetzt melden", "Report Vehicle Now")}
        </Link>
        <Link
          href="/agb"
          className="rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:border-amber-500"
        >
          {t("AGB & Rechtliches lesen", "Read Terms & Legal Info")}
        </Link>
      </div>
    </div>
  );
}
