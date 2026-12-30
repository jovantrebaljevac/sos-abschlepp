"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileWarning,
  Globe,
  Info,
  MapPin,
  Phone,
  Radio,
  RotateCw,
  ShieldCheck,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { BERLIN_BEZIRKE } from "@/lib/i18n";
import type { DriverLookupResult } from "@/lib/types";

function formatGermanPlateInput(raw: string, prev: string = ""): string {
  let cleaned = raw
    .toUpperCase()
    .replace(/\s+/g, "-")
    .replace(/[^A-ZÄÖÜ0-9-]/g, "")
    .replace(/-{2,}/g, "-");
  if (cleaned.length > prev.length) {
    cleaned = cleaned.replace(/^([A-ZÄÖÜ]{1,3}-[A-ZÄÖÜ]{1,2})(\d)/, "$1-$2");
  }
  return cleaned;
}

function EuPlateBadge({ foreign }: { foreign: boolean }) {
  if (foreign) {
    return (
      <div className="flex w-12 shrink-0 flex-col items-center justify-center bg-slate-800 text-amber-400">
        <Globe className="h-4 w-4" />
        <span className="mt-0.5 text-[10px] font-extrabold tracking-wider">INT</span>
      </div>
    );
  }

  return (
    <div className="flex w-12 shrink-0 flex-col items-center justify-between bg-[#003399] py-1.5 text-white">
      {/* 12 EU stars circle */}
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#FFCC00]" fill="currentColor" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 30 * Math.PI) / 180;
          const cx = 12 + Math.cos(angle) * 8.2;
          const cy = 12 + Math.sin(angle) * 8.2;
          return <circle key={i} cx={cx} cy={cy} r="1.2" />;
        })}
      </svg>
      <span className="text-sm font-black leading-none tracking-tight">D</span>
    </div>
  );
}

export default function AbgeschlepptPage() {
  const { t } = useLang();

  // Interactive Freischalten Card State
  const [isForeignPlate, setIsForeignPlate] = useState(false);
  const [query, setQuery] = useState("");
  const [ort, setOrt] = useState("Berlin");
  const [customOrt, setCustomOrt] = useState("");
  const [authorizedInterest, setAuthorizedInterest] = useState(false);

  const [lookupError, setLookupError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  const [info, setInfo] = useState<DriverLookupResult>({
    found: false,
    yardName: "SoS Abschlepp Verwahrhof Berlin-Lichtenberg",
    yardAddress: "Herzbergstraße 84, 10365 Berlin",
    yardPhone: "+381641211193",
    yardHours: "Mo–So 00:00–24:00 (24/7 nach Anruf)",
    baseFeeEur: 265,
    dailyStorageEur: 22,
    paymentMethods: ["EC-/Girocard", "Kreditkarte", "Barzahlung", "Vorab-Überweisung"],
  });

  // Objection (Widerspruch) state
  const [wCaseOrPlate, setWCaseOrPlate] = useState("");
  const [wName, setWName] = useState("");
  const [wEmail, setWEmail] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wReason, setWReason] = useState("");
  const [wBusy, setWBusy] = useState(false);
  const [wResult, setWResult] = useState<string | null>(null);
  const [wError, setWError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/lookup")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Partial<DriverLookupResult> | null) => {
        if (active && data?.yardPhone) {
          setInfo((prev) => ({
            ...prev,
            ...data,
            paymentMethods: data.paymentMethods ?? prev.paymentMethods,
          }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function handlePlateChange(value: string) {
    if (isForeignPlate) {
      setQuery(value.toUpperCase());
    } else {
      setQuery(formatGermanPlateInput(value, query));
    }
    setLookupError(null);
  }

  function togglePlateMode() {
    setIsForeignPlate((prev) => !prev);
    setQuery("");
    setLookupError(null);
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError(null);

    const cleanedPlate = query.trim();
    const resolvedOrt =
      ort === "__custom__" ? customOrt.trim() : ort.trim();

    if (!cleanedPlate) {
      setLookupError(
        t(
          "Bitte geben Sie Ihr KFZ-Kennzeichen (oder Vorgangs-ID) ein.",
          "Please enter your license plate (or Case ID)."
        )
      );
      return;
    }
    if (!resolvedOrt) {
      setLookupError(
        t(
          "Bitte geben Sie den Ort des Fahrzeugs an.",
          "Please select or enter the vehicle location."
        )
      );
      return;
    }
    if (!authorizedInterest) {
      setLookupError(
        t(
          "Bitte bestätigen Sie gemäß DSGVO, dass Sie Halter oder berechtigter Fahrer sind.",
          "Please confirm under GDPR that you are the holder or authorized driver."
        )
      );
      return;
    }

    setSearching(true);
    setSearched(false);
    try {
      const params = new URLSearchParams({
        q: cleanedPlate,
        ort: resolvedOrt,
      });
      const res = await fetch(`/api/lookup?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as Partial<DriverLookupResult>;
        setInfo((prev) => ({
          ...prev,
          ...data,
          paymentMethods: data.paymentMethods ?? prev.paymentMethods,
        }));
        if (data.found && (data.caseNumber || data.licensePlate)) {
          setWCaseOrPlate(data.caseNumber || data.licensePlate || cleanedPlate);
        } else {
          setWCaseOrPlate(cleanedPlate.toUpperCase());
        }
      }
    } catch {
      // keep existing yard info
    } finally {
      setSearching(false);
      setSearched(true);
    }
  }

  async function submitObjection(e: React.FormEvent) {
    e.preventDefault();
    setWBusy(true);
    setWError(null);
    setWResult(null);
    const normalizedWPhone = wPhone.trim()
      ? `+49 ${wPhone.replace(/^\s*(?:\+49|0049)\s*/, "").trim().replace(/^0+/, "")}`
      : "";
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseNumberOrPlate: wCaseOrPlate,
          driverName: wName,
          driverEmail: wEmail,
          driverPhone: normalizedWPhone,
          reason: wReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWError(data.error ?? t("Fehler beim Senden.", "Failed to submit objection."));
      } else {
        setWResult(
          `${data.objectionId}: ${t(
            "Ihr Widerspruch wurde registriert und wird durch unsere Rechts-/Dispo-Abteilung geprüft.",
            "Your objection has been registered and forwarded for review."
          )}`
        );
        setWReason("");
      }
    } catch {
      setWError(t("Netzwerkfehler.", "Network error."));
    } finally {
      setWBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      {/* Interactive Freischalten Card — Parknotruf style in SoS Abschlepp colors */}
      <div className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-amber-500/35 bg-slate-900/90 shadow-2xl shadow-amber-500/10">
        {/* Top Brand Bar */}
        <div className="flex items-center justify-between bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 px-6 py-4 text-slate-950">
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest opacity-80">
              SoS Abschlepp • Berlin 24/7
            </div>
            <h1 className="text-xl font-extrabold sm:text-2xl">
              {t("Freischalten & Status abfragen", "Vehicle Release & Status Lookup")}
            </h1>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/15">
            <Radio className="h-6 w-6 text-slate-950" />
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleLookup} className="space-y-5 p-6 sm:p-8">
          {/* Interactive License Plate Input */}
          <div>
            <label className="block text-sm font-extrabold text-white">
              {t("KFZ-Kennzeichen", "License Plate")}
              <span className="text-amber-400">*</span>
            </label>

            <div className="mt-2 flex h-14 overflow-hidden rounded-xl border-2 border-slate-700 bg-white shadow-inner focus-within:border-amber-400">
              <EuPlateBadge foreign={isForeignPlate} />
              <input
                value={query}
                onChange={(e) => handlePlateChange(e.target.value)}
                placeholder={
                  isForeignPlate
                    ? t("z. B. W-12345X oder BER-2026-DEMO", "e.g. Foreign plate or Case ID")
                    : "B-SOS-2026"
                }
                aria-label="KFZ-Kennzeichen"
                className="min-w-0 flex-1 bg-white px-3 font-mono text-lg font-extrabold uppercase tracking-wider text-slate-950 placeholder:text-slate-400 outline-none sm:px-4 sm:text-2xl"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={togglePlateMode}
                className="inline-flex items-center gap-1.5 font-semibold text-amber-400 hover:text-amber-300"
              >
                <span>
                  {isForeignPlate
                    ? t("Deutsches Kennzeichen (D) eingeben", "Enter German license plate (D)")
                    : t("Ein ausländisches Kennzeichen eingeben", "Enter a foreign license plate")}
                </span>
                <RotateCw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsForeignPlate(false);
                  setQuery("B-SOS-2026");
                  setOrt("Berlin");
                  setAuthorizedInterest(true);
                }}
                className="text-[11px] text-slate-400 underline hover:text-amber-300"
              >
                {t("Demo testen (B-SOS-2026)", "Try demo (B-SOS-2026)")}
              </button>
            </div>

            {!isForeignPlate && (
              <div className="mt-2.5 flex items-start gap-2 text-xs text-slate-400">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  {t(
                    "Geben Sie ein Leerzeichen ein, um zum nächsten Abschnitt des Kennzeichens zu wechseln (z. B. B SOS 2026 → B-SOS-2026).",
                    "Press space to jump to the next plate segment (e.g. B SOS 2026 → B-SOS-2026)."
                  )}
                </span>
              </div>
            )}
          </div>

          {/* Ort des Fahrzeugs */}
          <div>
            <label className="block text-sm font-extrabold text-white">
              {t("Ort des Fahrzeugs", "Vehicle Location")}
              <span className="text-amber-400">*</span>
            </label>
            <select
              value={ort}
              onChange={(e) => {
                setOrt(e.target.value);
                setLookupError(null);
              }}
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
            >
              <option value="Berlin">
                {t("Berlin (Alle Bezirke)", "Berlin (All Districts)")}
              </option>
              {BERLIN_BEZIRKE.map((b) => (
                <option key={b} value={b}>
                  Berlin — {b}
                </option>
              ))}
              <option value="__custom__">
                {t("Anderen Ort / Gemeinde eingeben…", "Enter another city / municipality…")}
              </option>
            </select>

            {ort === "__custom__" && (
              <input
                value={customOrt}
                onChange={(e) => setCustomOrt(e.target.value)}
                placeholder={t("Stadt oder Gemeinde eingeben...", "Enter city or municipality...")}
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-400"
              />
            )}

            <p className="mt-1.5 text-xs text-slate-400">
              {t(
                "Bitte geben Sie den Ort an, an dem Sie Ihr Fahrzeug zuletzt abgestellt haben.",
                "Please enter the location where your vehicle was last parked."
              )}
            </p>
          </div>

          {/* Mandatory DSGVO Checkbox */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 text-xs leading-relaxed text-slate-300">
            <input
              type="checkbox"
              checked={authorizedInterest}
              onChange={(e) => {
                setAuthorizedInterest(e.target.checked);
                setLookupError(null);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-amber-500"
            />
            <span>
              {t(
                "Ich bestätige, dass ich Halter des Fahrzeugs, berechtigter Fahrer oder anderweitig zur Abfrage berechtigter bin und ein berechtigtes Interesse an der Klärung und Abwicklung dieses Vorgangs habe.",
                "I confirm that I am the vehicle holder, authorized driver, or otherwise entitled to make this inquiry and have a legitimate interest in resolving this matter."
              )}
              <span className="text-amber-400">*</span>
            </span>
          </label>

          {lookupError && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {lookupError}
            </p>
          )}

          {/* CTA Pill Button */}
          <div className="pt-1 text-center">
            <button
              type="submit"
              disabled={searching}
              className="inline-flex w-full items-center justify-center rounded-full bg-amber-500 px-8 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-50 sm:w-auto sm:min-w-[240px]"
            >
              {searching
                ? t("WIRD GEPRÜFT...", "CHECKING...")
                : t("STATUS ABFRAGEN", "CHECK STATUS")}
            </button>
          </div>
        </form>
      </div>

      {/* Lookup Results & Yard Details */}
      {searched && info.found && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-base font-extrabold text-emerald-300">
              {info.caseNumber} • {info.licensePlate}
            </span>
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200">
              {info.statusLabelDe || info.status}
            </span>
          </div>
          {info.towedFromAddress && (
            <p className="text-sm text-slate-200">
              <strong>{t("Abgeschleppt von:", "Towed from:")}</strong> {info.towedFromAddress}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-5 text-sm text-slate-200">
            <span>
              <strong>{t("Grundtarif PKW:", "Base Tow Fee:")}</strong> {info.baseFeeEur},00 €
            </span>
            <span>
              <strong>{t("Standzeit / Tag:", "Daily Storage:")}</strong> {info.dailyStorageEur},00 €
            </span>
          </div>
        </div>
      )}

      {searched && !info.found && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-200">
          {t(
            "Kein laufender Vorgang zu diesem Kennzeichen und Ort gefunden. Falls Ihr Fahrzeug gerade erst abgeschleppt wurde, rufen Sie bitte direkt unsere 24/7-Leitstelle an.",
            "No active record found for this plate and location. If your vehicle was just towed, please call our 24/7 dispatch hotline directly."
          )}
        </div>
      )}

      {/* Yard Info & 24/7 Phone */}
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
          <ShieldCheck className="h-4 w-4" />
          {t("Direktkontakt zum Berliner Verwahrhof (24/7)", "Direct Contact — Berlin Impound Yard (24/7)")}
        </div>

        <a
          href={`tel:${info.yardPhone.replace(/\s+/g, "")}`}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-4 py-4 text-center text-sm font-extrabold text-slate-950 transition hover:bg-emerald-400 sm:text-base"
        >
          <Phone className="h-5 w-5" />
          {info.yardPhone} — {t("24/7 Verwahrhof anrufen", "Call 24/7 Impound Yard")}
        </a>

        <div className="grid gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center gap-2 font-semibold text-white">
              <MapPin className="h-4 w-4 text-amber-400" />
              {info.yardName}
            </div>
            <p className="mt-1 text-xs text-slate-300">{info.yardAddress}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Clock className="h-4 w-4 text-amber-400" />
              {t("Abholung", "Pickup Hours")}
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {t(info.yardHours, "Mon–Sun 00:00–24:00 (24/7 upon call)")}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center gap-2 font-semibold text-white">
              <CreditCard className="h-4 w-4 text-amber-400" />
              {t("Zahlungsoptionen", "Payment Options")}
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {(info.paymentMethods ?? ["EC-/Girocard", "Kreditkarte", "Barzahlung"]).join(" • ")}{" "}
              <Link href="/agb" className="text-amber-400 underline">
                ({t("Tarife", "Fee schedule")})
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Widerspruch (Objection) Form */}
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <FileWarning className="h-5 w-5 text-amber-400" />
            {t("Widerspruch / Einwendung einreichen", "Submit Formal Objection (Widerspruch)")}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {t(
              "Wenn Sie der Ansicht sind, dass eine Parkberechtigung vorlag oder die Beschilderung unzureichend war, senden Sie uns Ihren begründeten Widerspruch zur Prüfung.",
              "If you believe you had valid parking permission or signage was insufficient, submit your objection for legal & dispatch review."
            )}
          </p>
        </div>

        {wResult ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            <span>{wResult}</span>
          </div>
        ) : (
          <form onSubmit={submitObjection} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={wCaseOrPlate}
                onChange={(e) => setWCaseOrPlate(e.target.value)}
                placeholder={t("Kennzeichen oder Vorgangs-ID *", "Plate or Case ID *")}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
              />
              <input
                required
                value={wName}
                onChange={(e) => setWName(e.target.value)}
                placeholder={t("Name Fahrzeughalter / Fahrer *", "Holder / Driver Name *")}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
              />
              <input
                required
                type="email"
                value={wEmail}
                onChange={(e) => setWEmail(e.target.value)}
                placeholder={t("E-Mail für Rückmeldung *", "Email for reply *")}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
              />
              <div className="flex overflow-hidden rounded-xl border border-slate-700 bg-slate-950 focus-within:border-amber-500">
                <span className="flex items-center border-r border-slate-800 bg-slate-900 px-3 text-sm font-bold text-amber-400">
                  +49
                </span>
                <input
                  type="tel"
                  value={wPhone}
                  onChange={(e) =>
                    setWPhone(e.target.value.replace(/^\s*(?:\+49|0049)\s*/, ""))
                  }
                  placeholder={t("176 1234567 (optional)", "176 1234567 (optional)")}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>

            <textarea
              required
              rows={3}
              value={wReason}
              onChange={(e) => setWReason(e.target.value)}
              placeholder={t(
                "Begründung des Widerspruchs (z. B. Parkausweis Nr. ..., Mieterlaubnis, fehlende Beschilderung) *",
                "Reason for objection (e.g. permit no., tenant permission, missing signage) *"
              )}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            />

            {wError && <p className="text-xs text-rose-400">{wError}</p>}

            <button
              type="submit"
              disabled={wBusy}
              className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-6 py-3 text-sm font-bold text-amber-300 hover:bg-amber-500/25 disabled:opacity-50"
            >
              {wBusy
                ? t("Wird gesendet...", "Sending...")
                : t("Widerspruch einreichen", "Submit Objection")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
