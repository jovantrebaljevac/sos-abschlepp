"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, Settings2, ShieldCheck } from "lucide-react";
import { useLang } from "./LanguageProvider";

export interface CookieConsentState {
  necessary: true;
  analytics: boolean;
  maps: boolean;
  decidedAt: string;
}

const STORAGE_KEY = "sos_cookie_consent_v1";

export function CookieConsentBanner() {
  const { t } = useLang();
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [maps, setMaps] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        queueMicrotask(() => setVisible(true));
      } else {
        const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
        queueMicrotask(() => {
          setAnalytics(Boolean(parsed.analytics));
          setMaps(parsed.maps !== false);
        });
      }
    } catch {
      queueMicrotask(() => setVisible(true));
    }

    function handleReopen() {
      setShowDetails(true);
      setVisible(true);
    }

    window.addEventListener("pw:open-cookie-settings", handleReopen);
    return () => window.removeEventListener("pw:open-cookie-settings", handleReopen);
  }, []);

  function saveConsent(nextAnalytics: boolean, nextMaps: boolean) {
    const payload: CookieConsentState = {
      necessary: true,
      analytics: nextAnalytics,
      maps: nextMaps,
      decidedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    setAnalytics(nextAnalytics);
    setMaps(nextMaps);
    setVisible(false);
    setShowDetails(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={t("Cookie-Einstellungen", "Cookie Settings")}
      className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto border-t border-slate-700 bg-slate-950/95 p-4 shadow-2xl backdrop-blur-md sm:p-6"
    >
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 text-xs leading-relaxed text-slate-300">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Cookie className="h-4 w-4 text-amber-400" />
              {t(
                "Datenschutz & Cookie-Einstellungen (DSGVO / TDDDG)",
                "Privacy & Cookie Preferences (GDPR)"
              )}
            </div>
            <p>
              {t(
                "Wir verwenden technisch notwendige Speicherungen (z. B. Sprachwahl & Meldeformular) sowie optionale Dienste (Kartenansicht & anonymisierte Statistik). Details finden Sie in unserer ",
                "We use strictly necessary storage (e.g. language & report state) as well as optional services (map embeds & anonymized analytics). Details in our "
              )}
              <Link href="/datenschutz" className="text-amber-400 underline">
                {t("Datenschutzerklärung", "Privacy Policy")}
              </Link>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {t("Einstellungen", "Customize")}
            </button>
            <button
              type="button"
              onClick={() => saveConsent(false, false)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:border-slate-500"
            >
              {t("Nur notwendige", "Reject optional")}
            </button>
            <button
              type="button"
              onClick={() => saveConsent(true, true)}
              className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              {t("Alle akzeptieren", "Accept all")}
            </button>
          </div>
        </div>

        {showDetails && (
          <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <div className="flex items-center justify-between font-bold text-white">
                <span>{t("Technisch notwendig", "Strictly Necessary")}</span>
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-1 text-slate-400">
                {t(
                  "Erforderlich für Meldeformular, GPS-Sicherung und Sitzungssicherheit (immer aktiv).",
                  "Required for reporting workflow, GPS verification and session integrity (always active)."
                )}
              </p>
            </div>

            <label className="flex cursor-pointer flex-col justify-between rounded-xl border border-slate-800 bg-slate-950 p-3">
              <div className="flex items-center justify-between font-bold text-white">
                <span>{t("Karten & Standortdienste", "Maps & Location Embeds")}</span>
                <input
                  type="checkbox"
                  checked={maps}
                  onChange={(e) => setMaps(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </div>
              <p className="mt-1 text-slate-400">
                {t(
                  "Externe Kartenlinks zur Verortung des Stellplatzes und Verwahrhofs.",
                  "External map integrations for parking location and impound yard."
                )}
              </p>
            </label>

            <label className="flex cursor-pointer flex-col justify-between rounded-xl border border-slate-800 bg-slate-950 p-3">
              <div className="flex items-center justify-between font-bold text-white">
                <span>{t("Statistik / Analytik", "Analytics")}</span>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </div>
              <p className="mt-1 text-slate-400">
                {t(
                  "Optionale Reichweitenmessung zur Verbesserung unserer Anfahrtszeiten.",
                  "Optional aggregated metrics to improve dispatch response times."
                )}
              </p>
            </label>

            <div className="sm:col-span-3 flex justify-end">
              <button
                type="button"
                onClick={() => saveConsent(analytics, maps)}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                {t("Auswahl speichern", "Save selection")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
