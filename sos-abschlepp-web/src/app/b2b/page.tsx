"use client";

import { useState } from "react";
import { Building2, CheckCircle2, FileText, ShieldCheck, Signpost } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { BERLIN_BEZIRKE } from "@/lib/i18n";
import type { OrgType } from "@/lib/types";

export default function B2BPage() {
  const { t } = useLang();
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<OrgType>("hausverwaltung");
  const [estimatedSpots, setEstimatedSpots] = useState(25);
  const [bezirk, setBezirk] = useState<string>("Mitte");
  const [wantsSignagePackage, setWantsSignagePackage] = useState(true);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitLead(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/b2b", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "lead",
          companyName,
          contactName,
          email,
          phone: phone.trim() ? `+49 ${phone.replace(/^\s*(?:\+49|0049)\s*/, "").trim().replace(/^0+/, "")}` : "",
          type,
          estimatedSpots,
          bezirk,
          wantsSignagePackage,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t("Fehler beim Senden.", "Failed to submit inquiry."));
      } else {
        setDone(true);
      }
    } catch {
      setError(t("Netzwerkfehler.", "Network error."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <Building2 className="h-3.5 w-3.5" />
            {t(
              "B2B Berlin • Hausverwaltungen & Gewerbe",
              "B2B Berlin • Property Management & Commercial"
            )}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">
            {t(
              "Dauerhaft freie Zufahrten & Stellplätze — ohne Kosten für Ihre Verwaltung",
              "Always Clear Driveways & Parking Spaces — At Zero Cost to Management"
            )}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            {t(
              "Ideal für Berliner Hausverwaltungen, Supermärkte, Arztpraxen, Hotels und Firmenhöfe. Ihre Mieter oder Hausmeister melden Falschparker in 60 Sekunden per App — unsere eigene Flotte übernimmt.",
              "Ideal for Berlin property managers (Hausverwaltungen), supermarkets, clinics, hotels, and company courtyards. Your tenants or caretakers report vehicles in 60 seconds — our own fleet handles the rest."
            )}
          </p>

          <div className="mt-8 space-y-4">
            {[
              {
                icon: ShieldCheck,
                title: t(
                  "0 € Grundgebühr & kein Leerfahrt-Risiko",
                  "€0 Base Fee & Zero Empty-Run Risk"
                ),
                desc: t(
                  "Durch Abtretung nach § 398 BGB trägt allein der Falschparker die Kosten.",
                  "Via claim assignment (§ 398 BGB), all costs are borne solely by the offending driver."
                ),
              },
              {
                icon: FileText,
                title: t(
                  "Digitale Beweissicherung & Einsatzprotokoll",
                  "Digital Evidence & Dispatch Reports"
                ),
                desc: t(
                  "Jeder Vorgang wird mit Fotos, Zeitstempel, Unterschrift und Polizeimeldung dokumentiert.",
                  "Every case is documented with timestamped photos, signature, and Berlin Police notification."
                ),
              },
              {
                icon: Signpost,
                title: t(
                  "Rechtssicheres Beschilderungs-Paket",
                  "Legally Compliant Signage Package"
                ),
                desc: t(
                  "Wir liefern geprüfte Hinweisschilder für Ihre Einfahrten und Stellplätze in Berlin.",
                  "We supply legally verified warning signs for your driveways and private parking lots in Berlin."
                ),
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex gap-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-5"
              >
                <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <h3 className="font-bold text-white">{item.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-white">
            {t("B2B-Rahmenvertrag anfragen", "Request B2B Framework Agreement")}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {t(
              "Unverbindliche Einrichtung innerhalb von 24 Stunden.",
              "Non-binding onboarding and setup within 24 hours."
            )}
          </p>

          {done ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6">
              <CheckCircle2 className="h-8 w-8 text-emerald-400" />
              <h3 className="mt-3 text-lg font-bold text-white">
                {t("Anfrage erfolgreich übermittelt!", "Inquiry successfully submitted!")}
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                {t(
                  "Unser Berliner B2B-Team meldet sich kurzfristig zur Abstimmung Ihrer Standorte und Beschilderung.",
                  "Our Berlin B2B team will contact you shortly to set up your locations and signage."
                )}
              </p>
            </div>
          ) : (
            <form onSubmit={submitLead} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  {t("Unternehmen / Hausverwaltung *", "Company / Property Management *")}
                </label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder={t(
                    "z. B. Spreeblick Hausverwaltung GmbH",
                    "e.g. Spreeblick Property Management GmbH"
                  )}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    {t("Ansprechpartner *", "Contact Person *")}
                  </label>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder={t("Vor- & Nachname", "Full name")}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    {t("Kategorie", "Category")}
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as OrgType)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                  >
                    <option value="hausverwaltung">
                      {t("Betreiber / Verwaltung / WEG", "Operator / Property Management")}
                    </option>
                    <option value="commercial">
                      {t("Gewerbe / Handel / Praxis", "Commercial / Retail / Clinic")}
                    </option>
                    <option value="private">
                      {t("Privateigentümer", "Private Owner")}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    {t("E-Mail *", "Email *")}
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@company.de"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    {t("Telefon", "Phone")}
                  </label>
                  <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-700 bg-slate-950 focus-within:border-amber-500">
                    <span className="flex items-center border-r border-slate-800 bg-slate-900 px-3 text-sm font-bold text-amber-400">
                      +49
                    </span>
                    <input
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/^\s*(?:\+49|0049)\s*/, ""))
                      }
                      placeholder="30 1234567"
                      className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    {t("Anzahl Stellplätze (ca.)", "Approx. Number of Spaces")}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={estimatedSpots}
                    onChange={(e) => setEstimatedSpots(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    {t("Berliner Bezirk", "Berlin District")}
                  </label>
                  <select
                    value={bezirk}
                    onChange={(e) => setBezirk(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                  >
                    {BERLIN_BEZIRKE.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={wantsSignagePackage}
                  onChange={(e) => setWantsSignagePackage(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 accent-amber-500"
                />
                {t(
                  "Kostenlose Beratung zur Parkplatz-Beschilderung gewünscht",
                  "Request free consultation on private parking signage"
                )}
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  {t("Hinweise / Objekte", "Notes / Property Addresses")}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                />
              </div>

              {error && <p className="text-sm text-rose-400">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-amber-500 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
              >
                {submitting
                  ? t("Wird gesendet...", "Sending...")
                  : t("B2B-Anfrage absenden", "Submit B2B Request")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
