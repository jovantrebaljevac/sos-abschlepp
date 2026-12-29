"use client";

import { LegalDraftNotice, LegalNavPills } from "@/components/LegalLayout";
import { useLang } from "@/components/LanguageProvider";

export default function DatenschutzPage() {
  const { t } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <LegalNavPills current="/datenschutz" />
      <LegalDraftNotice />

      <article className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm leading-relaxed text-slate-300 sm:p-8">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
          {t("Datenschutzerklärung (DSGVO)", "Privacy Policy (GDPR)")}
        </h1>

        <section>
          <h2 className="text-base font-bold text-white">
            {t("1. Verantwortliche Stelle", "1. Data Controller")}
          </h2>
          <p className="mt-2">
            {t(
              "Verantwortlich für die Datenverarbeitung auf dieser Website und in der App ist der Betreiber von SoS Abschlepp, Herzbergstraße 84, 10365 Berlin, Telefon: +381 64 121 1193, E-Mail: jovantrebaljevac@gmail.com.",
              "The controller responsible for data processing on this website and in the app is SoS Abschlepp, Herzbergstraße 84, 10365 Berlin, Germany, Phone: +381 64 121 1193, Email: jovantrebaljevac@gmail.com."
            )}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t(
              "2. Verarbeitete Kategorien personenbezogener Daten",
              "2. Categories of Personal Data Processed"
            )}
          </h2>
          <p className="mt-2">
            {t(
              "Wir verarbeiten bei Meldungen, Halterabfragen und Widersprüchen insbesondere: amtliche Kennzeichen und Fahrzeugmerkmale, Beweisfotos (Nahaufnahme und Weitwinkel), verifizierte GPS-Standortkoordinaten, exakte Aufnahme- und Signaturzeitstempel, IP-Adressen (Audit-Log), SHA-256-Prüfsummen, elektronische Unterschriften (Abtretungserklärung) sowie Kontaktdaten (Name, E-Mail, Telefonnummer, Status Eigentümer/Mieter/Hausverwaltung).",
              "For reports, owner lookups and objections, we process: license plates and vehicle descriptions, evidence photos (close-up and wide shot), verified GPS coordinates, exact capture and signature timestamps, IP addresses (audit log), SHA-256 checksums, electronic signatures (claim assignment), and contact details (name, email, phone, owner/tenant/manager status)."
            )}
          </p>
          <p className="mt-2">
            <strong>{t("Rechtsgrundlagen:", "Legal bases:")}</strong>{" "}
            {t(
              "Art. 6 Abs. 1 lit. b DSGVO (Vertragsdurchführung mit dem Auftraggeber), Art. 6 Abs. 1 lit. f DSGVO (überwiegendes berechtigtes Interesse an Beweissicherung, Beseitigung verbotener Eigenmacht §§ 858, 859 BGB, Abwehr von Falschmeldungen und Rechtsdurchsetzung gegen den Störer) sowie Art. 6 Abs. 1 lit. c DSGVO (gesetzliche Aufbewahrungspflichten).",
              "Art. 6(1)(b) GDPR (contract performance), Art. 6(1)(f) GDPR (legitimate interest in evidence preservation, removing unlawful trespass under §§ 858, 859 BGB, preventing false reports, and enforcing reimbursement claims), and Art. 6(1)(c) GDPR (statutory retention obligations)."
            )}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t(
              "3. Empfänger & Weitergabe an Dritte",
              "3. Recipients & Third-Party Disclosure"
            )}
          </h2>
          <p className="mt-2">
            {t(
              "Eine Weitergabe erfolgt zweckgebunden ausschließlich an: (a) unsere eigene Disposition und eingesetzte Abschlepppartner bzw. Fahrer vor Ort, (b) die Polizei Berlin (gesetzliche/polizeiliche Umsetzungsmeldung zur Vermeidung von Diebstahlsanzeigen), (c) beauftragte Rechtsanwälte, Gerichte und lizenzierte RDG-Inkassounternehmen im Rahmen der Halterermittlung (Halterauskunft beim KBA/Zulassungsstelle) und Forderungsdurchsetzung, sowie (d) E-Mail-/SMS-Infrastrukturdienstleister innerhalb der EU.",
              "Data is shared strictly on a need-to-know basis with: (a) our dispatch team and assigned towing partners/drivers, (b) Berlin Police (standard towing notification), (c) commissioned attorneys, courts, and licensed RDG collection agencies for vehicle holder inquiries (Halterauskunft) and fee enforcement, and (d) EU-based email/SMS infrastructure providers."
            )}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t(
              "4. Speicherdauer & Löschfristen",
              "4. Storage Duration & Deletion Deadlines"
            )}
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              {t(
                "Abgelehnte oder nicht ausgeführte Vorgänge ohne Zahlungsanspruch: Löschung spätestens nach 30 Tagen.",
                "Rejected or unexecuted cases without financial claims: deleted within 30 days."
              )}
            </li>
            <li>
              {t(
                "Laufende Abschlepp-, Widerspruchs- und Inkassoverfahren: Speicherung bis zur vollständigen Erfüllung bzw. rechtskräftigen Klärung (regelmäßige Verjährungsfrist 3 Jahre nach § 195 BGB).",
                "Active towing, objection and collection files: retained until final settlement or expiration of the 3-year statutory limitation period (§ 195 BGB)."
              )}
            </li>
            <li>
              {t(
                "Abrechnungs-, Buchungs- und Vertragsunterlagen (inkl. Signatur-Audit-Log): gesetzliche Aufbewahrungsfrist von 6 bis 10 Jahren gemäß § 257 HGB und § 147 AO.",
                "Accounting, invoice and contract records (incl. signature audit logs): retained for 6 to 10 years pursuant to German tax and commercial law (§ 257 HGB, § 147 AO)."
              )}
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t("5. Cookies & Ihre Rechte (Art. 15–21 DSGVO)", "5. Cookies & Your Rights (Art. 15–21 GDPR)")}
          </h2>
          <p className="mt-2">
            {t(
              "Sie können optionale Cookies und Karten-/Statistikdienste jederzeit über den Cookie-Banner oder den Link im Footer widerrufen. Zudem stehen Ihnen das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch sowie Beschwerde bei der Berliner Beauftragten für Datenschutz und Informationsfreiheit zu.",
              "You may withdraw optional cookie consent anytime via the footer settings link. Under GDPR you have rights of access, rectification, erasure, restriction, data portability, objection, and complaint to the Berlin Data Protection Authority."
            )}
          </p>
        </section>
      </article>
    </div>
  );
}
