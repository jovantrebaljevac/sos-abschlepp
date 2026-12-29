"use client";

import { LegalNavPills } from "@/components/LegalLayout";
import { useLang } from "@/components/LanguageProvider";

export default function BarrierefreiheitPage() {
  const { t } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <LegalNavPills current="/barrierefreiheit" />

      <article className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm leading-relaxed text-slate-300 sm:p-8">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
          {t("Erklärung zur Barrierefreiheit", "Accessibility Statement")}
        </h1>

        <section>
          <p>
            {t(
              "Wir sind bemüht, unsere Website sowie unsere mobile App im Einklang mit den Vorgaben des Barrierefreiheitsstärkungsgesetzes (BFSG) und den Anforderungen der WCAG 2.1 (Konformitätsstufe AA) barrierefrei zugänglich zu machen.",
              "We strive to make our website and mobile app accessible in accordance with the German Accessibility Strengthening Act (BFSG) and WCAG 2.1 (Conformance Level AA)."
            )}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t("Stand der Vereinbarkeit", "Compliance Status")}
          </h2>
          <p className="mt-2">
            {t(
              "Alle Hauptfunktionen (Falschparker melden, B2B-Anfrage, Verwahrhof-Kontakt) sind kontrastreich gestaltet, per Tastatur bedienbar und auf mobilen Bildschirmen mit Vergrößerung nutzbar. Alternativ steht unsere telefonische 24/7-Annahme jederzeit direkt zur Verfügung.",
              "All core features (reporting vehicles, B2B inquiries, impound yard contact) are designed with high contrast, keyboard navigability, and mobile zoom support. Alternatively, our 24/7 phone hotline is available around the clock."
            )}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-white">
            {t("Barrieren melden & Kontakt", "Feedback & Contact")}
          </h2>
          <p className="mt-2">
            {t(
              "Sollten Ihnen Mängel bei der barrierefreien Nutzung auffallen, kontaktieren Sie uns bitte unter ",
              "If you encounter any accessibility barriers, please contact us at "
            )}
            <span className="text-amber-300">jovantrebaljevac@gmail.com</span>{" "}
            {t("oder telefonisch unter", "or by phone at")} +381 64 121 1193.
          </p>
        </section>
      </article>
    </div>
  );
}
