"use client";

import Link from "next/link";
import { useLang } from "./LanguageProvider";

export function LegalDraftNotice() {
  const { t } = useLang();

  return (
    <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
      <strong>
        {t(
          "Rechtlicher Hinweis (Vorlage für den Live-Betrieb):",
          "Legal Notice (Draft for Live Operations):"
        )}
      </strong>{" "}
      {t(
        "Dieser strukturierte Text orientiert sich am branchenüblichen Aufbau in Deutschland. Vor dem öffentlichen Start in Berlin müssen Unternehmensdaten (Rechtsform, Handelsregister, USt-IdNr.) eingesetzt und der finale Wortlaut durch einen deutschen Rechtsanwalt freigegeben werden.",
        "This structured text follows standard German towing industry practice. Before public launch in Berlin, official company details (legal form, commercial register, VAT ID) must be inserted and the final wording reviewed by a German lawyer."
      )}
    </div>
  );
}

export function LegalNavPills({ current }: { current: string }) {
  const { t } = useLang();

  const items = [
    { href: "/agb", label: t("AGB", "Terms (AGB)") },
    { href: "/widerrufsrecht", label: t("Widerrufsrecht", "Withdrawal") },
    { href: "/datenschutz", label: t("Datenschutz", "Privacy (GDPR)") },
    { href: "/impressum", label: t("Impressum", "Legal Notice") },
    { href: "/barrierefreiheit", label: t("Barrierefreiheit", "Accessibility") },
  ];

  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
            current === item.href
              ? "border-amber-500 bg-amber-500 text-slate-950"
              : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
