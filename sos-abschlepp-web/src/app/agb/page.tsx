"use client";

import { LegalDraftNotice, LegalNavPills } from "@/components/LegalLayout";
import { useLang } from "@/components/LanguageProvider";

export default function AGBPage() {
  const { t } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <LegalNavPills current="/agb" />
      <LegalDraftNotice />

      <article className="space-y-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm leading-relaxed text-slate-300 sm:p-8">
        <header>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            {t(
              "Allgemeine Geschäftsbedingungen (AGB) & Transparente Kostentabelle",
              "General Terms and Conditions (AGB) & Transparent Fee Schedule"
            )}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {t(
              "Stand: 2026 • Teil A: Auftraggeber (Eigentümer, Mieter, Hausverwaltungen) • Teil B: Falschparker / Fahrzeughalter",
              "Version: 2026 • Part A: Property Owners/Tenants • Part B: Offending Drivers / Vehicle Holders"
            )}
          </p>
        </header>

        {/* TEIL A */}
        <div className="space-y-5 border-b border-slate-800 pb-8">
          <div className="inline-block rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
            {t(
              "TEIL A — Bedingungen für Auftraggeber (Melder von Falschparkern)",
              "PART A — Terms for Clients (Property Owners, Tenants, Property Managers)"
            )}
          </div>

          <section>
            <h2 className="text-base font-bold text-white">
              {t("§ 1 Geltungsbereich & Vertragspartner", "§ 1 Scope & Contracting Parties")}
            </h2>
            <p className="mt-2">
              {t(
                "(1) Diese Bedingungen (Teil A) gelten für sämtliche Verträge über das Umsetzen bzw. Abschleppen unberechtigt auf Privatgrundstücken abgestellter Kraftfahrzeuge zwischen dem berechtigten Auftraggeber (Eigentümer, Mieter, Pächter oder Hausverwaltung) und SoS Abschlepp.",
                "(1) Part A governs all contracts for towing or relocating vehicles parked unlawfully on private property between the authorized Client (owner, tenant, or property manager) and SoS Abschlepp."
              )}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white">
              {t("§ 2 Leistungsgegenstand & Auftragserteilung", "§ 2 Services & Order Conclusion")}
            </h2>
            <p className="mt-2">
              {t(
                "Nach Übermittlung von mindestens zwei Pflicht-Beweisfotos (Nahaufnahme Kennzeichen + Weitwinkel Parkplatz/Beschilderung), GPS-Koordinaten, Zeitstempel und digitaler Abtretungsunterschrift prüft unsere Disposition den Vorgang und entsendet bei Berechtigung ein eigenes Abschleppfahrzeug.",
                "Upon submission of at least two mandatory evidence photos (close-up plate + wide context/signage), GPS coordinates, timestamp, and digital assignment signature, our dispatch team reviews the claim and deploys a tow truck."
              )}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white">
              {t("§ 3 Kostenfreiheit & Abtretung an Erfüllung statt (§ 398 BGB)", "§ 3 €0 Fee & Assignment in Lieu of Performance (§ 398 BGB)")}
            </h2>
            <p className="mt-2">
              {t(
                "Für den berechtigten Auftraggeber ist die Beauftragung grundsätzlich kostenlos (0 € — auch bei einer Leerfahrt). Zur Abgeltung tritt der Auftraggeber seinen Schadensersatz- und Aufwendungsersatzanspruch (§§ 858, 859, 823 Abs. 2 BGB) gemäß § 398 BGB an Erfüllung statt (§ 364 Abs. 1 BGB) an SoS Abschlepp ab.",
                "For authorized Clients, commissioning a tow is free of charge (€0 — including empty runs). To settle all costs, the Client assigns their statutory reimbursement claim against the offender (§ 398 BGB) in lieu of performance (§ 364(1) BGB) to SoS Abschlepp."
              )}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white">
              {t("§ 4 Pflichten, Beschilderung & Metadaten", "§ 4 Signage & Mandatory Photo Metadata")}
            </h2>
            <p className="mt-2">
              {t(
                "Der Privatparkplatz muss eindeutig beschildert bzw. als Privatgrund erkennbar sein. Jede Meldung erfordert unveränderte Fotos mit verifizierten GPS-Koordinaten und Aufnahmezeitstempel.",
                "Private parking must be clearly signed or identifiable. Every report requires authentic photos with verified GPS coordinates and capture timestamps."
              )}
            </p>
          </section>

          <section className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
            <h2 className="text-base font-bold text-white">
              {t("§ 5 Schutzklausel bei Falschmeldung & Missbrauch", "§ 5 Anti-False-Report Liability & Indemnity Clause")}
            </h2>
            <p className="mt-2">
              {t(
                "Bei unberechtigter, wahrheitswidriger oder manipulierter Meldung (fehlende Berechtigung, erteilte Parkerlaubnis, falsche Fotos/Angaben) haftet der Auftraggeber voll für Anfahrts-, Leerfahrt-, Abschlepp-, Verwahr- sowie Rechtsverfolgungskosten und stellt SoS Abschlepp auf erstes Anfordern von sämtlichen Ansprüchen Dritter frei. Strafanzeige (§ 263 StGB) bleibt vorbehalten.",
                "If a report proves unauthorized, untruthful, or manipulated, the Client is fully liable for all dispatch, empty-run, towing, storage, and legal costs and indemnifies SoS Abschlepp on first demand against third-party claims."
              )}
            </p>
          </section>
        </div>

        {/* TEIL B */}
        <div className="space-y-5">
          <div className="inline-block rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-bold text-sky-300">
            {t(
              "TEIL B — Bedingungen & Transparente Kostentabelle für Falschparker (Fahrer / Halter)",
              "PART B — Terms & Transparent Pricing for Offending Drivers / Vehicle Holders"
            )}
          </div>

          <section>
            <h2 className="text-base font-bold text-white">
              {t("§ 6 Rechtsgrundlage & Hinweisschilder vor Ort", "§ 6 Legal Basis & On-Site Signage")}
            </h2>
            <p className="mt-2">
              {t(
                "Wer ein Kraftfahrzeug ohne Berechtigung auf einem gekennzeichneten Privatgrundstück abstellt, begeht verbotene Eigenmacht (§ 858 BGB). Durch die Beschilderung vor Ort wird ausdrücklich auf die kostenpflichtige Umsetzung hingewiesen. Die geltend gemachten Kosten entsprechen den ortsüblichen Tarifen in Berlin gemäß BGH-Rechtsprechung.",
                "Parking without permission on marked private property constitutes unlawful trespass (§ 858 BGB). On-site warning signs give notice of fee-based towing. Charged rates follow standard Berlin market tariffs compliant with German Federal Court (BGH) case law."
              )}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-white">
              {t("§ 7 Transparente Kostentabelle (Berlin, inkl. MwSt.)", "§ 7 Transparent Price List (Berlin, incl. VAT)")}
            </h2>
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900 text-slate-300">
                  <tr>
                    <th className="px-4 py-3">{t("Leistung", "Service Item")}</th>
                    <th className="px-4 py-3">{t("Tarif (brutto)", "Fee (gross)")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  <tr>
                    <td className="px-4 py-3">{t("Abschleppvorgang / Umsetzung PKW (Mo–Fr, 06:00–20:00 Uhr)", "Standard Car Tow (Mon–Fri, 06:00–20:00)")}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-amber-300">265,00 €</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">{t("Nacht-, Wochenend- & Feiertagszuschlag (20:00–06:00 Uhr / Sa–So)", "Night / Weekend / Holiday Surcharge")}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-amber-300">+ 45,00 €</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">{t("Leerfahrt / Abbruch vor Ort (Fahrzeug entfernt sich bei Anfahrt)", "Empty Run / Aborted On-Site Call-out")}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-amber-300">115,00 €</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">{t("Verwahrhof-Standzeit je angefangenem Kalendertag (nach Umsetzung)", "Impound Yard Storage per Calendar Day")}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-amber-300">22,00 € / {t("Tag", "day")}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">{t("Beweissicherung, Dokumentation & Abwicklungspauschale", "Evidence Documentation & Processing Fee")}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-emerald-300">{t("inklusive", "included")}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-base font-bold text-white">
              {t("§ 8 Herausgabe, Zahlung, Halterabfrage & Widerspruch", "§ 8 Vehicle Release, Payment, Owner Lookup & Objection")}
            </h2>
            <p className="mt-2">
              {t(
                "(1) Die Herausgabe auf unserem Verwahrhof erfolgt gegen Vorlage von Personalausweis/Reisepass, Fahrzeugschein sowie Zahlung der angefallenen Kosten per EC-/Girocard, Kreditkarte oder Barzahlung. Bei Nichtabholung bzw. Leerfahrt erfolgt eine Halterabfrage beim Kraftfahrt-Bundesamt / der Zulassungsstelle über unsere Partnerkanzlei bzw. RDG-Inkassopartner; die hierdurch entstehenden Gebühren und Verzugskosten trägt der Halter.",
                "(1) Vehicles are released at our impound yard upon presenting photo ID, vehicle registration, and payment by debit/credit card or cash. If a vehicle is not collected or leaves prior to towing, registered holder lookup (Halterauskunft) and collection are conducted through our partner law firm / RDG collection partner at the holder's expense."
              )}
            </p>
            <p className="mt-2">
              {t(
                "(2) Einwendungen oder ein Widerspruch gegen eine Berechnung können jederzeit digital über unser Fahrer-Portal (/abgeschleppt) oder per E-Mail eingereicht werden.",
                "(2) Objections (Widerspruch) may be submitted anytime via our Driver Portal (/abgeschleppt) or by email."
              )}
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
