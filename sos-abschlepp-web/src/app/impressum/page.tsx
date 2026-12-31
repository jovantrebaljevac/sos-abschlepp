"use client";

import { LegalDraftNotice, LegalNavPills } from "@/components/LegalLayout";
import { useLang } from "@/components/LanguageProvider";

export default function ImpressumPage() {
  const { t } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <LegalNavPills current="/impressum" />
      <LegalDraftNotice />

      <article className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm leading-relaxed text-slate-300 sm:p-8">
        <header>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            {t("Impressum (§ 5 DDG)", "Legal Notice / Impressum (§ 5 DDG)")}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {t(
              "Pflichtangaben gemäß § 5 Digitale-Dienste-Gesetz (DDG) & § 18 Abs. 2 MStV",
              "Mandatory statutory disclosures pursuant to § 5 DDG (Germany)"
            )}
          </p>
        </header>

        <section>
          <h2 className="text-base font-bold text-white">
            {t(
              "1. Anbieter & Ladungsfähige Geschäftsadresse",
              "1. Company Name & Registered Business Address"
            )}
          </h2>
          <div className="mt-2 space-y-1.5 rounded-xl border border-amber-500/25 bg-slate-950 p-4 font-mono text-xs text-slate-200">
            <p>
              <span className="text-amber-400">[VOLLSTÄNDIGER FIRMENNAME inkl. Rechtsform, z. B. SOS Abschlepp UG (haftungsbeschränkt) / GmbH]</span>
            </p>
            <p>
              <span className="text-amber-400">[LADUNGSFÄHIGE GESCHÄFTSADRESSE – Straße &amp; Hausnummer, kein Postfach! z. B. Herzbergstraße 84]</span>
            </p>
            <p>
              <span className="text-amber-400">[PLZ &amp; ORT – z. B. 10365 Berlin, Deutschland]</span>
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t("2. Vertretungsberechtigte Geschäftsführung", "2. Managing Director")}
          </h2>
          <p className="mt-2">
            {t("Vertreten durch den Geschäftsführer:", "Represented by Managing Director:")}{" "}
            <span className="font-mono text-xs text-amber-400">
              [VOR- UND NACHNAME DES GESCHÄFTSFÜHRERS]
            </span>
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t("3. Kontakt (E-Mail & Telefon)", "3. Contact (Email & Phone)")}
          </h2>
          <p className="mt-2">
            {t("Telefon (24/7-Leitstelle):", "Phone (24/7 Dispatch):")}{" "}
            <span className="font-mono text-xs text-amber-400">[TELEFONNUMMER – Testbetrieb: +381 64 121 1193]</span>
            <br />
            {t("E-Mail:", "Email:")}{" "}
            <span className="font-mono text-xs text-amber-400">[GESCHÄFTS-E-MAIL – Testbetrieb: jovantrebaljevac@gmail.com]</span>
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t(
              "4. Handelsregister, Amtsgericht & Umsatzsteuer-ID",
              "4. Commercial Register, Registry Court & VAT ID"
            )}
          </h2>
          <div className="mt-2 space-y-1.5 rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs">
            <p>
              {t("Registergericht (Amtsgericht):", "Registry Court:")}{" "}
              <span className="font-mono text-amber-400">
                [AMTSGERICHT – z. B. Amtsgericht Charlottenburg (Berlin)]
              </span>
            </p>
            <p>
              {t("Handelsregisternummer:", "Commercial Register Number:")}{" "}
              <span className="font-mono text-amber-400">[HRB-NUMMER – z. B. HRB 000000 B]</span>
            </p>
            <p>
              {t("Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG:", "VAT ID pursuant to § 27a UStG:")}{" "}
              <span className="font-mono text-amber-400">[USt-IdNr. – z. B. DE000000000]</span>
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t(
              "5. Verbraucherstreitbeilegung (§ 36 VSBG)",
              "5. Consumer Dispute Resolution (§ 36 VSBG)"
            )}
          </h2>
          <p className="mt-2">
            {t(
              "Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
              "We are neither willing nor obliged to participate in dispute resolution proceedings before a consumer arbitration board."
            )}
          </p>
        </section>
      </article>
    </div>
  );
}
