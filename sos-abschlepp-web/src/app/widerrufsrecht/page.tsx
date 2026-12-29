"use client";

import { LegalDraftNotice, LegalNavPills } from "@/components/LegalLayout";
import { useLang } from "@/components/LanguageProvider";

export default function WiderrufsrechtPage() {
  const { t } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <LegalNavPills current="/widerrufsrecht" />
      <LegalDraftNotice />

      <article className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm leading-relaxed text-slate-300 sm:p-8">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
          {t(
            "Widerrufsbelehrung & Widerrufsrecht (B2C)",
            "Cancellation Policy & Right of Withdrawal (B2C)"
          )}
        </h1>

        <section>
          <h2 className="text-base font-bold text-white">
            {t("Widerrufsrecht für Verbraucher (14 Tage)", "14-Day Right of Withdrawal for Consumers")}
          </h2>
          <p className="mt-2">
            {t(
              "Sofern Sie den Auftrag als Verbraucher (§ 13 BGB) außerhalb von B2B-Gewerbeverträgen erteilen, steht Ihnen grundsätzlich ein gesetzliches Widerrufsrecht von vierzehn Tagen ohne Angabe von Gründen ab dem Tag des Vertragsabschlusses zu.",
              "Where you place an order as a consumer (§ 13 BGB, B2C), you generally have a statutory 14-day right of withdrawal without giving reasons starting from the date of contract conclusion."
            )}
          </p>
          <p className="mt-2">
            {t(
              "Um Ihr Widerrufsrecht auszuüben, informieren Sie uns mittels eindeutiger Erklärung (z. B. per E-Mail an jovantrebaljevac@gmail.com oder telefonisch unter +381 64 121 1193) unter Angabe der Vorgangsnummer.",
              "To exercise this right, notify us clearly (e.g. by email to jovantrebaljevac@gmail.com or phone +381 64 121 1193) quoting your case number."
            )}
          </p>
        </section>

        <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <h2 className="text-base font-bold text-white">
            {t(
              "Wichtiger gesetzlicher Ausnahmetatbestand: Vorzeitiges Erlöschen bei Soforteinsatz (§ 356 Abs. 4 BGB)",
              "Important Statutory Exception: Early Expiry for Immediate Towing Dispatch (§ 356(4) BGB)"
            )}
          </h2>
          <p className="mt-2">
            {t(
              "Bei der Meldung eines Falschparkers handelt es sich um einen eilbedürftigen Soforteinsatz. Mit Absenden der Meldung verlangen Sie ausdrücklich, dass SoS Abschlepp sofort — also noch vor Ablauf der 14-tägigen Widerrufsfrist — mit der Ausführung der Dienstleistung (Disposition, Anfahrt und Umsetzung des Fahrzeugs) beginnt. Ihr Widerrufsrecht erlischt gemäß § 356 Abs. 4 Nr. 1 BGB vorzeitig, sobald die Dienstleistung vollständig erbracht wurde (Eintreffen vor Ort bzw. erfolgte Umsetzung), nachdem Sie zuvor ausdrücklich zugestimmt und Ihre Kenntnis vom Erlöschen bestätigt haben.",
              "Reporting an unauthorized vehicle requires immediate emergency dispatch. By submitting a report, you expressly request that SoS Abschlepp begin executing the service immediately — prior to expiry of the 14-day withdrawal period. Under § 356(4) No. 1 BGB, your right of withdrawal expires early once the service has been fully performed, subject to your prior express consent and acknowledgement."
            )}
          </p>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <h2 className="text-sm font-bold text-white">
            {t("Muster-Widerrufsformular", "Model Withdrawal Form")}
          </h2>
          <p className="mt-2 text-xs text-slate-400">
            {t(
              "(Wenn Sie den Vertrag vor Ausführung widerrufen wollen, füllen Sie bitte dieses Formular aus und senden Sie es per E-Mail zurück.)",
              "(If you wish to withdraw before service execution, complete and return this form by email.)"
            )}
            <br />
            {t("An:", "To:")} SoS Abschlepp, Herzbergstraße 84, 10365 Berlin •{" "}
            {t("E-Mail:", "Email:")} jovantrebaljevac@gmail.com
            <br />
            {t(
              "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über die Erbringung der folgenden Dienstleistung (*):",
              "I/We (*) hereby withdraw from my/our (*) contract for the provision of the following service (*):"
            )}
            <br />
            {t(
              "Bestellt am (*) / Vorgangsnummer (BER-...):",
              "Ordered on (*) / Case number (BER-...):"
            )}{" "}
            _________
            <br />
            {t(
              "Name & Anschrift des/der Verbraucher(s):",
              "Name & address of consumer(s):"
            )}{" "}
            _________
            <br />
            {t("Datum:", "Date:")} _________
          </p>
        </section>
      </article>
    </div>
  );
}
