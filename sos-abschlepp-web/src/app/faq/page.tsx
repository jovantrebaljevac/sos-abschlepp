"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, HelpCircle } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

const FAQ_ITEMS = [
  {
    qDe: "Kostet mich das Abschleppen als Parkplatzbesitzer oder Mieter wirklich 0 €?",
    qEn: "Does towing really cost me €0 as a parking space owner or tenant?",
    aDe: "Ja. Bei berechtigter Meldung auf Ihrem Privatgrundstück treten Sie Ihren Schadensersatzanspruch nach § 398 BGB an Erfüllung statt an uns ab. Wir holen die Kosten direkt vom Falschparker – Sie zahlen nichts.",
    aEn: "Yes. For legitimate reports on your private property, you assign your reimbursement claim under § 398 BGB in lieu of performance to us. We collect all fees directly from the offender — you pay nothing.",
  },
  {
    qDe: "Was passiert, wenn der Falschparker wegfährt, bevor der LKW da ist (Leerfahrt)?",
    qEn: "What happens if the driver leaves before the tow truck arrives (empty run)?",
    aDe: "Auch bei einer Leerfahrt entstehen für Sie als berechtigten Auftraggeber keine Kosten. Wir machen die Leerfahrtkosten direkt gegenüber dem Fahrzeughalter geltend.",
    aEn: "Even on an empty run (Leerfahrt), you as an authorized client pay €0. We claim any dispatch costs directly from the registered vehicle owner.",
  },
  {
    qDe: "Warum kommt in Berlin auf Privatparkplätzen nicht einfach die Polizei?",
    qEn: "Why don't Berlin Police or Ordnungsamt tow cars from private lots?",
    aDe: "Polizei und Ordnungsamt sind in Berlin grundsätzlich nur für das öffentliche Straßenland zuständig. Auf privaten Höfen, Einfahrten und Kundenparkplätzen greift das Zivilrecht (§§ 858, 859 BGB).",
    aEn: "In Berlin, Police and Ordnungsamt are generally only responsible for public streets. On private courtyards, driveways, and customer lots, civil self-help law (§§ 858, 859 BGB) applies.",
  },
  {
    qDe: "Wie schnell ist ein Abschleppwagen vor Ort?",
    qEn: "How quickly will a tow truck arrive on site?",
    aDe: "Da wir in Berlin mit eigener Flotte fahren, sind wir je nach Bezirk und Verkehrslage meist innerhalb von 25–45 Minuten vor Ort.",
    aEn: "Because we operate our own fleet in Berlin, we usually arrive within 25–45 minutes depending on district and traffic.",
  },
  {
    qDe: "Muss mein Privatparkplatz beschildert sein?",
    qEn: "Does my private parking space need warning signage?",
    aDe: "Ja, für maximale Rechtssicherheit sollte eindeutig erkennbar sein, dass es sich um einen Privatparkplatz handelt (z. B. Hinweisschild oder eindeutige Zufahrt/Schranke).",
    aEn: "Yes, for full legal enforceability it should be clearly recognizable as private property (e.g. via a warning sign, gate, or private driveway marking).",
  },
  {
    qDe: "Wird die Polizei Berlin nach dem Abschleppen informiert?",
    qEn: "Is Berlin Police notified after towing a vehicle?",
    aDe: "Ja, jede Umsetzung wird ordnungsgemäß gemeldet, damit der Halter sein Fahrzeug auffinden kann und kein Diebstahlsverdacht entsteht.",
    aEn: "Yes, every tow is formally reported so the vehicle owner can locate their car and no false theft report is filed.",
  },
];

export default function FAQPage() {
  const { lang, t } = useLang();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
          <HelpCircle className="h-3.5 w-3.5" />
          FAQ • Berlin
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-white">
          {t("Häufig gestellte Fragen", "Frequently Asked Questions")}
        </h1>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.qDe}
              className="rounded-2xl border border-slate-800 bg-slate-900/60"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 p-5 text-left"
              >
                <span className="text-sm font-bold text-white sm:text-base">
                  {lang === "de" ? item.qDe : item.qEn}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-amber-400 transition ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-800 px-5 py-4 text-sm leading-relaxed text-slate-300">
                  {lang === "de" ? item.aDe : item.aEn}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-950 p-6 text-center">
        <p className="text-sm text-slate-300">
          {t("Parkplatz aktuell blockiert?", "Is your parking space currently blocked?")}
        </p>
        <Link
          href="/app"
          className="mt-3 inline-block rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          {t("Jetzt Falschparker melden (0 €)", "Report Vehicle Now (€0)")}
        </Link>
      </div>
    </div>
  );
}
