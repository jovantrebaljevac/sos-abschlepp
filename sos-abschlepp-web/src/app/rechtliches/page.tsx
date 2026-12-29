"use client";

import Link from "next/link";
import { LegalDraftNotice, LegalNavPills } from "@/components/LegalLayout";
import { useLang } from "@/components/LanguageProvider";

export default function RechtlichesPage() {
  const { t } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <LegalNavPills current="" />
      <LegalDraftNotice />

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            href: "/agb",
            title: t(
              "Allgemeine Geschäftsbedingungen (AGB)",
              "Terms & Conditions (AGB)"
            ),
            desc: t(
              "Vertragsbedingungen, Kostenlosigkeit, Abtretung (§ 398 BGB) & Leerfahrt.",
              "Contract terms, €0 cost model, claim assignment (§ 398 BGB) & empty runs."
            ),
          },
          {
            href: "/widerrufsrecht",
            title: t("Widerrufsrecht", "Right of Withdrawal"),
            desc: t(
              "Widerrufsbelehrung, Soforteinsatz (§ 356 Abs. 4 BGB) & Musterformular.",
              "Cancellation policy, immediate dispatch (§ 356(4) BGB) & model form."
            ),
          },
          {
            href: "/datenschutz",
            title: t("Datenschutz (DSGVO)", "Privacy Policy (GDPR)"),
            desc: t(
              "Umgang mit Beweisfotos, Kennzeichen & EU-Datenverarbeitung.",
              "Handling of evidence photos, license plates & EU data processing."
            ),
          },
          {
            href: "/impressum",
            title: t("Impressum (§ 5 DDG)", "Legal Notice (§ 5 DDG)"),
            desc: t(
              "Unternehmensangaben, Kontakt & Registerdaten.",
              "Company details, 24/7 contact & commercial register information."
            ),
          },
          {
            href: "/barrierefreiheit",
            title: t("Barrierefreiheit (BFSG)", "Accessibility (BFSG)"),
            desc: t(
              "Erklärung zur Barrierefreiheit von Website und App.",
              "Accessibility statement for website and mobile app."
            ),
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-amber-500"
          >
            <h2 className="font-bold text-white">{item.title}</h2>
            <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
