"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Download,
  FileText,
  LocateFixed,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { SignaturePad } from "@/components/SignaturePad";
import {
  ABTRETUNG_CONTRACT_TEXT_DE,
  ABTRETUNG_CONTRACT_VERSION,
  downloadCaseConfirmationPdf,
} from "@/lib/case-pdf";
import { BERLIN_BEZIRKE } from "@/lib/i18n";
import { extractJpegExifMetadata } from "@/lib/photo-metadata";
import type {
  CaseReport,
  EvidencePhoto,
  EvidencePhotoKind,
  ReporterRole,
  SignatureAuditLog,
} from "@/lib/types";

const PRESET_REASONS_DE = [
  "Einfahrt / Hof blockiert",
  "Steht auf meinem Stellplatz",
  "Feuerwehrzufahrt blockiert",
  "Kundenparkplatz ohne Berechtigung",
];

const PRESET_REASONS_EN = [
  "Driveway / courtyard blocked",
  "Parked on my private space",
  "Fire lane blocked",
  "Customer parking without permit",
];

interface DraftPhoto {
  id: string;
  kind: EvidencePhotoKind;
  dataUrl: string;
  capturedAt: string;
  gpsLat: number | null;
  gpsLng: number | null;
  gpsAccuracyM?: number;
  source: string;
}

interface GpsFix {
  lat: number;
  lng: number;
  accuracyM?: number;
  acquiredAt: string;
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function sha256Text(text: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return `client-${text.length}`;
}

export default function MelderWizardPage() {
  const { lang, t } = useLang();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Mandatory 2 photos + optional damage photo + GPS
  const [closeupPhoto, setCloseupPhoto] = useState<DraftPhoto | null>(null);
  const [widePhoto, setWidePhoto] = useState<DraftPhoto | null>(null);
  const [damagePhotos, setDamagePhotos] = useState<DraftPhoto[]>([]);

  const [gpsFix, setGpsFix] = useState<GpsFix | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsDeniedOrFailed, setGpsDeniedOrFailed] = useState(false);
  const [manualLat, setManualLat] = useState("52.52000");
  const [manualLng, setManualLng] = useState("13.40500");

  // Step 2: Location, vehicle & Reporter role/contact
  const [streetAddress, setStreetAddress] = useState("");
  const [spotDescription, setSpotDescription] = useState("");
  const [bezirk, setBezirk] = useState<string>("Mitte");
  const [licensePlate, setLicensePlate] = useState("");
  const [vehicleDescription, setVehicleDescription] = useState("");
  const [violationNotes, setViolationNotes] = useState(PRESET_REASONS_DE[0]);

  const [reporterRole, setReporterRole] = useState<ReporterRole>("eigentuemer");
  const [reporterName, setReporterName] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [reporterPhone, setReporterPhone] = useState("");

  // Step 3: Contract, false-report clause, signature & audit
  const [confirmedSignage, setConfirmedSignage] = useState(false);
  const [truthfulDeclarationAccepted, setTruthfulDeclarationAccepted] =
    useState(false);
  const [sendCopyToReporter, setSendCopyToReporter] = useState(true);
  const [signature, setSignature] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [completedReport, setCompletedReport] = useState<CaseReport | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsDeniedOrFailed(true);
      return;
    }
    setGpsBusy(true);
    setGpsDeniedOrFailed(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const fix: GpsFix = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: pos.coords.accuracy,
          acquiredAt: new Date(pos.timestamp || Date.now()).toISOString(),
        };
        setGpsFix(fix);
        setGpsBusy(false);
        setGpsDeniedOrFailed(false);
        const applyFix = (p: DraftPhoto | null) =>
          p && (p.gpsLat === null || p.gpsLng === null)
            ? {
                ...p,
                gpsLat: fix.lat,
                gpsLng: fix.lng,
                gpsAccuracyM: fix.accuracyM,
                source: p.source.includes("exif")
                  ? "exif-time+browser-gps"
                  : "browser-gps",
              }
            : p;
        setCloseupPhoto((prev) => applyFix(prev));
        setWidePhoto((prev) => applyFix(prev));
        setDamagePhotos((prev) =>
          prev.map((item) => applyFix(item) ?? item)
        );
      },
      () => {
        setGpsBusy(false);
        setGpsDeniedOrFailed(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sos_melder_profile_v3");
      if (saved) {
        const p = JSON.parse(saved) as {
          reporterName?: string;
          reporterEmail?: string;
          reporterPhone?: string;
          reporterRole?: ReporterRole;
          streetAddress?: string;
          spotDescription?: string;
          bezirk?: string;
        };
        queueMicrotask(() => {
          if (p.reporterName) setReporterName(p.reporterName);
          if (p.reporterEmail) setReporterEmail(p.reporterEmail);
          if (p.reporterPhone) setReporterPhone(p.reporterPhone);
          if (p.reporterRole) setReporterRole(p.reporterRole);
          if (p.streetAddress) setStreetAddress(p.streetAddress);
          if (p.spotDescription) setSpotDescription(p.spotDescription);
          if (p.bezirk) setBezirk(p.bezirk);
        });
      }
    } catch {
      // ignore storage errors
    }
    queueMicrotask(() => {
      requestGps();
    });
  }, [requestGps]);

  function getResolvedCoords(): { lat: number; lng: number; acc?: number; fallback: boolean } | null {
    if (gpsFix) {
      return {
        lat: gpsFix.lat,
        lng: gpsFix.lng,
        acc: gpsFix.accuracyM,
        fallback: false,
      };
    }
    const parsedLat = Number(manualLat.replace(",", "."));
    const parsedLng = Number(manualLng.replace(",", "."));
    if (
      gpsDeniedOrFailed &&
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180 &&
      !(parsedLat === 0 && parsedLng === 0)
    ) {
      return { lat: parsedLat, lng: parsedLng, fallback: true };
    }
    return null;
  }

  async function processUploadedFile(
    file: File,
    kind: EvidencePhotoKind
  ): Promise<DraftPhoto> {
    const [exif, dataUrl] = await Promise.all([
      extractJpegExifMetadata(file),
      compressImageFile(file),
    ]);
    const coords = getResolvedCoords();
    const capturedAt =
      exif.capturedAt ||
      (file.lastModified
        ? new Date(file.lastModified).toISOString()
        : new Date().toISOString());

    const gpsLat =
      typeof exif.gpsLat === "number" ? exif.gpsLat : coords?.lat ?? null;
    const gpsLng =
      typeof exif.gpsLng === "number" ? exif.gpsLng : coords?.lng ?? null;

    const source =
      typeof exif.gpsLat === "number"
        ? "exif-gps+time"
        : coords
        ? coords.fallback
          ? "manual-fallback+time"
          : "browser-gps+time"
        : "pending-gps";

    return {
      id: `${kind}-${Date.now()}`,
      kind,
      dataUrl,
      capturedAt,
      gpsLat,
      gpsLng,
      gpsAccuracyM: coords?.acc,
      source,
    };
  }

  async function handleSlotFile(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: EvidencePhotoKind
  ) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    if (kind === "plate_closeup") {
      const processed = await processUploadedFile(files[0], "plate_closeup");
      setCloseupPhoto(processed);
    } else if (kind === "wide_context") {
      const processed = await processUploadedFile(files[0], "wide_context");
      setWidePhoto(processed);
    } else {
      const processed = await Promise.all(
        files.slice(0, 2).map((f) => processUploadedFile(f, "damage_optional"))
      );
      setDamagePhotos((prev) => [...prev, ...processed].slice(0, 2));
    }
    if (!gpsFix && !gpsDeniedOrFailed) {
      requestGps();
    }
  }

  function applyManualFallbackToPhotos() {
    const coords = getResolvedCoords();
    if (!coords) return;
    const patch = (p: DraftPhoto | null) =>
      p && (p.gpsLat === null || p.gpsLng === null)
        ? {
            ...p,
            gpsLat: coords.lat,
            gpsLng: coords.lng,
            source: "manual-fallback+time",
          }
        : p;
    setCloseupPhoto((prev) => patch(prev));
    setWidePhoto((prev) => patch(prev));
    setDamagePhotos((prev) => prev.map((item) => patch(item) ?? item));
  }

  function goToStep2() {
    setError(null);
    if (!closeupPhoto || !widePhoto) {
      setError(
        t(
          "Bitte beide Pflichtfotos aufnehmen: (1) Nahaufnahme Fahrzeug/Kennzeichen und (2) Weitwinkel (Parklinien/Schild).",
          "Please upload both mandatory photos: (1) close-up plate and (2) wide context (parking lines/sign)."
        )
      );
      return;
    }
    applyManualFallbackToPhotos();
    const coords = getResolvedCoords();
    const cLat = closeupPhoto.gpsLat ?? coords?.lat ?? null;
    const cLng = closeupPhoto.gpsLng ?? coords?.lng ?? null;
    const wLat = widePhoto.gpsLat ?? coords?.lat ?? null;
    const wLng = widePhoto.gpsLng ?? coords?.lng ?? null;
    if (cLat === null || cLng === null || wLat === null || wLng === null) {
      setError(
        t(
          "GPS-Koordinaten fehlen. Bitte GPS im Browser erlauben oder die manuelle Koordinaten-Eingabe nutzen.",
          "GPS coordinates missing. Please allow browser GPS or enter fallback coordinates."
        )
      );
      return;
    }
    setStep(2);
  }

  function goToStep3() {
    setError(null);
    if (!licensePlate.trim()) {
      setError(t("Bitte Kennzeichen eingeben.", "Please enter the license plate."));
      return;
    }
    if (!streetAddress.trim() || !spotDescription.trim()) {
      setError(
        t(
          "Bitte genaue Adresse und kurze Beschreibung des Stellplatzes (z. B. Garage Nr. 4) eingeben.",
          "Please enter the exact Berlin address and short spot description (e.g. Garage #4)."
        )
      );
      return;
    }
    if (
      !reporterName.trim() ||
      !reporterEmail.trim() ||
      !reporterPhone.trim()
    ) {
      setError(
        t(
          "Bitte Name, E-Mail und Handynummer für die Bestätigung eingeben.",
          "Please enter your name, email address, and mobile number."
        )
      );
      return;
    }
    setStep(3);
  }

  async function handleSubmit() {
    setError(null);
    if (!closeupPhoto || !widePhoto) {
      setStep(1);
      return;
    }
    if (!confirmedSignage) {
      setError(
        t(
          "Bitte Beschilderung, AGB, Widerrufsrecht & Datenschutz bestätigen.",
          "Please accept signage, Terms (AGB), Withdrawal & Privacy Policy."
        )
      );
      return;
    }
    if (!truthfulDeclarationAccepted) {
      setError(
        t(
          "Bitte die Schutzklausel gegen Falschmeldungen akzeptieren.",
          "Please accept the anti-false-report liability clause."
        )
      );
      return;
    }
    if (!signature) {
      setError(
        t(
          "Bitte im weißen Feld unterschreiben (Signatur darf nicht leer sein).",
          "Please sign inside the white box (signature cannot be empty)."
        )
      );
      return;
    }

    const fallback = getResolvedCoords();
    const allDrafts = [closeupPhoto, widePhoto, ...damagePhotos];
    const finalizedPhotos: EvidencePhoto[] = [];

    for (const d of allDrafts) {
      const lat = d.gpsLat ?? fallback?.lat ?? null;
      const lng = d.gpsLng ?? fallback?.lng ?? null;
      if (lat === null || lng === null) {
        setError(
          t(
            "GPS-Metadaten fehlen. Bitte zu Schritt 1 zurückkehren.",
            "GPS metadata missing. Please return to Step 1."
          )
        );
        return;
      }
      finalizedPhotos.push({
        id: d.id,
        kind: d.kind,
        dataUrl: d.dataUrl,
        capturedAt: d.capturedAt,
        gpsLat: lat,
        gpsLng: lng,
        gpsAccuracyM: d.gpsAccuracyM ?? fallback?.acc,
        source: d.source === "pending-gps" ? "manual-fallback+time" : d.source,
      });
    }

    setSubmitting(true);
    try {
      try {
        localStorage.setItem(
          "sos_melder_profile_v3",
          JSON.stringify({
            reporterName,
            reporterEmail,
            reporterPhone,
            reporterRole,
            streetAddress,
            spotDescription,
            bezirk,
          })
        );
      } catch {
        // ignore storage errors
      }

      const signedAt = new Date().toISOString();
      const sigHash = await sha256Text(signature);

      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          streetAddress,
          spotDescription,
          bezirk,
          reporterRole,
          reporterName,
          reporterEmail,
          reporterPhone,
          sendCopyToReporter,
          licensePlate,
          vehicleDescription: vehicleDescription.trim() || "PKW",
          violationNotes,
          assignmentSignatureDataUrl: signature,
          signedAt,
          contractVersion: ABTRETUNG_CONTRACT_VERSION,
          photos: finalizedPhotos.map((p) => p.dataUrl),
          photoMetadata: finalizedPhotos.map((p) => ({
            kind: p.kind,
            capturedAt: p.capturedAt,
            gpsLat: p.gpsLat,
            gpsLng: p.gpsLng,
            gpsAccuracyM: p.gpsAccuracyM,
            source: p.source,
          })),
          gpsLat: finalizedPhotos[0].gpsLat,
          gpsLng: finalizedPhotos[0].gpsLng,
          gpsAccuracyM: finalizedPhotos[0].gpsAccuracyM,
          truthfulDeclarationAccepted: true,
          falseReportClauseVersion: "2026-v2",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t("Fehler beim Senden.", "Failed to send report."));
        setSubmitting(false);
        return;
      }

      const serverAudit: SignatureAuditLog = data.case?.auditLog ?? {
        signedAt,
        contractVersion: ABTRETUNG_CONTRACT_VERSION,
        ipAddress: "server-logged",
        signatureSha256: sigHash,
        truthfulDeclarationAccepted: true,
        falseReportClauseVersion: "2026-v2",
      };

      const caseObj: CaseReport = {
        caseNumber: data.case?.caseNumber ?? "BER",
        licensePlate: licensePlate.toUpperCase(),
        vehicleDescription: vehicleDescription.trim() || "PKW",
        streetAddress,
        spotDescription,
        bezirk,
        reporterRole,
        reporterName,
        reporterEmail,
        reporterPhone,
        violationNotes,
        photos: finalizedPhotos,
        assignmentSignatureDataUrl: signature,
        auditLog: serverAudit,
        towingDispatch: data.case?.dispatch,
        createdAt: signedAt,
      };

      setCompletedReport(caseObj);
      setCopyStatus(
        sendCopyToReporter
          ? data.case?.copyDeliveredVia
            ? t(
                `Bestätigungskopie an ${reporterEmail} gesendet.`,
                `Confirmation copy sent to ${reporterEmail}.`
              )
            : t(
                `Bestätigungskopie für ${reporterEmail} vorbereitet.`,
                `Confirmation copy prepared for ${reporterEmail}.`
              )
          : null
      );

      setCloseupPhoto(null);
      setWidePhoto(null);
      setDamagePhotos([]);
      setLicensePlate("");
      setVehicleDescription("");
      setSignature("");
      setConfirmedSignage(false);
      setTruthfulDeclarationAccepted(false);
      setStep(1);
    } catch {
      setError(t("Netzwerkfehler.", "Network error."));
    } finally {
      setSubmitting(false);
    }
  }

  const presets = lang === "de" ? PRESET_REASONS_DE : PRESET_REASONS_EN;

  const roleLabels: Record<ReporterRole, string> = {
    eigentuemer: t("Eigentümer", "Property Owner"),
    mieter: t("Mieter", "Tenant"),
    hausverwaltung: t("Hausverwaltung", "Property Manager"),
  };

  if (completedReport) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-emerald-500/30 bg-slate-900/80 p-7 text-center space-y-5">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-300 font-mono">
              {t("Vorgangs-ID:", "Case ID:")} {completedReport.caseNumber}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-white">
              {t("Meldung erfolgreich gesendet!", "Report Successfully Submitted!")}
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              {t(
                "Unser Berliner Abschlepp-Team wurde sofort informiert. Das Audit-Log Ihrer Signatur wurde gesichert.",
                "Our Berlin towing team was notified immediately and your signature audit log has been recorded."
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-left text-[11px] font-mono text-slate-300 space-y-1 break-words">
            <div className="font-bold text-amber-400">
              SignatureAuditLog ({completedReport.auditLog.contractVersion})
            </div>
            <div>Timestamp: {completedReport.auditLog.signedAt}</div>
            <div>IP: {completedReport.auditLog.ipAddress}</div>
            <div className="truncate">
              SHA-256: {completedReport.auditLog.signatureSha256}
            </div>
          </div>

          {copyStatus && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
              <Mail className="h-4 w-4 shrink-0" />
              <span>{copyStatus}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => downloadCaseConfirmationPdf(completedReport)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
          >
            <Download className="h-4 w-4" />
            {t("Bestätigungs-PDF herunterladen", "Download Confirmation PDF")}
          </button>

          <a
            href="tel:+381641211193"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-950 py-3.5 text-sm font-bold text-white hover:border-amber-500"
          >
            <Phone className="h-4 w-4 text-emerald-400" />
            {t("24/7 Notruf: +381 64 121 1193", "24/7 Hotline: +381 64 121 1193")}
          </a>

          <button
            type="button"
            onClick={() => setCompletedReport(null)}
            className="w-full rounded-2xl bg-amber-500 py-3.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400"
          >
            {t("Weiteres Fahrzeug melden", "Report Another Vehicle")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:px-6">
      {/* Progress bar */}
      <div className="mb-6">
        <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold leading-tight text-slate-400 sm:text-xs">
          <span className={step >= 1 ? "text-amber-400" : ""}>
            1. {t("2 Pflichtfotos & GPS", "2 Photos & GPS")}
          </span>
          <span className={step >= 2 ? "text-amber-400" : ""}>
            2. {t("Daten & Besitzrecht", "Details & Rights")}
          </span>
          <span className={step >= 3 ? "text-amber-400" : ""}>
            3. {t("Abtretung & Signatur", "Contract & Sign")}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <div className="h-2 rounded-full bg-amber-500" />
          <div
            className={`h-2 rounded-full transition ${
              step >= 2 ? "bg-amber-500" : "bg-slate-800"
            }`}
          />
          <div
            className={`h-2 rounded-full transition ${
              step >= 3 ? "bg-amber-500" : "bg-slate-800"
            }`}
          />
        </div>
      </div>

      {/* STEP 1 */}
      {step === 1 && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6 space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold text-white">
              {t("1. Fotos & GPS-Beweissicherung", "1. Photos & GPS Verification")}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {t(
                "Erforderlich: 1 Nahaufnahme (Kennzeichen) + 1 Weitwinkel (Parkplatz/Schild).",
                "Required: 1 close-up (license plate) + 1 wide shot (parking lines/sign)."
              )}
            </p>
          </div>

          {/* Mandatory GPS banner with fallback */}
          <div
            className={`space-y-3 rounded-2xl border p-3.5 text-xs ${
              gpsFix
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                : "border-amber-500/30 bg-amber-500/10 text-amber-200"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <LocateFixed className="h-4 w-4 shrink-0" />
                  {gpsFix
                    ? t("GPS-Standort verifiziert", "GPS Location Verified")
                    : t("GPS-Standort (oder Fallback)", "GPS Location (or Fallback)")}
                </div>
                {gpsFix ? (
                  <div className="font-mono text-[11px] opacity-90">
                    {gpsFix.lat.toFixed(5)}, {gpsFix.lng.toFixed(5)}
                    {typeof gpsFix.accuracyM === "number"
                      ? ` (±${Math.round(gpsFix.accuracyM)} m)`
                      : ""}
                  </div>
                ) : (
                  <div className="text-[11px] opacity-90">
                    {t(
                      "Falls GPS im Browser blockiert ist, können Koordinaten unten manuell ergänzt werden.",
                      "If browser GPS is blocked, enter fallback coordinates below."
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={requestGps}
                disabled={gpsBusy}
                className="shrink-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-[11px] font-bold text-white hover:border-amber-400"
              >
                {gpsBusy ? "..." : t("GPS erfassen", "Get GPS")}
              </button>
            </div>

            {!gpsFix && gpsDeniedOrFailed && (
              <div className="grid grid-cols-2 gap-2 border-t border-amber-500/20 pt-2">
                <input
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="Lat (52.52000)"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                />
                <input
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  placeholder="Lng (13.40500)"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>
            )}
          </div>

          {/* Photo Slot 1: Close-up */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-white">
              {t("Pflichtfoto 1: Nahaufnahme Fahrzeug & Kennzeichen *", "Mandatory Photo 1: Close-up Vehicle & Plate *")}
            </div>
            {closeupPhoto ? (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-slate-950 p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={closeupPhoto.dataUrl}
                  alt="Close-up"
                  className="h-14 w-20 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1 text-[11px]">
                  <div className="font-bold text-emerald-300">
                    {closeupPhoto.gpsLat !== null
                      ? `GPS ✓ ${closeupPhoto.gpsLat.toFixed(5)}, ${closeupPhoto.gpsLng!.toFixed(5)}`
                      : t("Fallback-GPS aktiv", "Fallback GPS ready")}
                  </div>
                  <div className="truncate font-mono text-slate-400">
                    {new Date(closeupPhoto.capturedAt).toLocaleString(
                      lang === "de" ? "de-DE" : "en-GB"
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCloseupPhoto(null)}
                  className="rounded p-1.5 text-rose-400 hover:bg-slate-900"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-500/50 bg-amber-500/10 py-5 text-sm font-bold text-white hover:bg-amber-500/15">
                <Camera className="h-5 w-5 text-amber-400" />
                {t("Nahaufnahme aufnehmen / wählen", "Take / Choose Close-up Photo")}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleSlotFile(e, "plate_closeup")}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Photo Slot 2: Wide context */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-white">
              {t("Pflichtfoto 2: Weitwinkel (Linien, Garage oder Schild) *", "Mandatory Photo 2: Wide Shot (Lines, Garage or Sign) *")}
            </div>
            {widePhoto ? (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-slate-950 p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={widePhoto.dataUrl}
                  alt="Wide"
                  className="h-14 w-20 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1 text-[11px]">
                  <div className="font-bold text-emerald-300">
                    {widePhoto.gpsLat !== null
                      ? `GPS ✓ ${widePhoto.gpsLat.toFixed(5)}, ${widePhoto.gpsLng!.toFixed(5)}`
                      : t("Fallback-GPS aktiv", "Fallback GPS ready")}
                  </div>
                  <div className="truncate font-mono text-slate-400">
                    {new Date(widePhoto.capturedAt).toLocaleString(
                      lang === "de" ? "de-DE" : "en-GB"
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWidePhoto(null)}
                  className="rounded p-1.5 text-rose-400 hover:bg-slate-900"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-500/50 bg-amber-500/10 py-5 text-sm font-bold text-white hover:bg-amber-500/15">
                <Camera className="h-5 w-5 text-amber-400" />
                {t("Weitwinkelaufnahme aufnehmen / wählen", "Take / Choose Wide Photo")}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleSlotFile(e, "wide_context")}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Photo Slot 3: Optional damage/extra */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-400">
              {t("Optional: Weitere Fotos / Vorschäden (max. 2)", "Optional: Extra / Pre-existing Damage Photos (max 2)")}
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950 py-3 text-xs font-semibold text-slate-300 hover:border-slate-500">
              <Camera className="h-4 w-4 text-slate-400" />
              {t("Zusatzfoto hinzufügen (optional)", "Add optional photo")}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={(e) => handleSlotFile(e, "damage_optional")}
                className="hidden"
              />
            </label>
            {damagePhotos.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {damagePhotos.map((dp, idx) => (
                  <div
                    key={dp.id}
                    className="relative overflow-hidden rounded-xl border border-slate-800"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={dp.dataUrl}
                      alt={`Extra ${idx + 1}`}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDamagePhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute right-1 top-1 rounded bg-slate-950/85 p-1 text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <p className="text-sm text-rose-400">{error}</p>}

          <button
            type="button"
            onClick={goToStep2}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-4 text-base font-extrabold text-slate-950 hover:bg-amber-400"
          >
            {t("Weiter zu Daten & Besitzrecht", "Continue to Details & Rights")}
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6 space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold text-white">
              {t("2. Fahrzeug, Adresse & Besitzrecht", "2. Vehicle, Address & Possession Rights")}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {t("Alle Pflichtfelder für rechtssicheres Abschleppen.", "Required details for lawful dispatch.")}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300">
              {t("Kennzeichen des Falschparkers *", "Vehicle License Plate *")}
            </label>
            <div className="mt-1.5 flex overflow-hidden rounded-xl border-2 border-slate-700 bg-white">
              <div className="flex w-10 shrink-0 items-center justify-center bg-blue-700 text-xs font-extrabold text-white">
                D
              </div>
              <input
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                placeholder="B-XY 1234"
                className="min-w-0 flex-1 bg-white px-3 py-3 font-mono text-lg font-extrabold uppercase tracking-wider text-slate-950 outline-none sm:px-4 sm:text-xl"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              {t("Genaue Adresse & Stellplatz-Beschreibung *", "Exact Address & Spot Description *")}
            </label>
            <input
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder={t("Straße & Hausnummer, PLZ *", "Street & house number, ZIP *")}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-500"
            />
            <input
              value={spotDescription}
              onChange={(e) => setSpotDescription(e.target.value)}
              placeholder={t("Kurze Ortsbeschreibung (z. B. Garage Nr. 4) *", "Short spot description (e.g. Garage #4) *")}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            />
            <select
              value={bezirk}
              onChange={(e) => setBezirk(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-500"
            >
              {BERLIN_BEZIRKE.map((b) => (
                <option key={b} value={b}>
                  Berlin — {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300">
              {t("Was ist passiert? (1 Klick)", "Violation type (1 tap)")}
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setViolationNotes(p)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    violationNotes === p
                      ? "border-amber-500 bg-amber-500/20 text-amber-300"
                      : "border-slate-700 bg-slate-950 text-slate-300"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <input
            value={vehicleDescription}
            onChange={(e) => setVehicleDescription(e.target.value)}
            placeholder={t("Marke / Farbe (optional, z. B. VW Golf Silber)", "Car / color (optional)")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          />

          {/* Reporter Status (Eigentümer / Mieter / Hausverwaltung) */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              {t("Ihr Status / Besitzrecht *", "Your Authorization Role *")}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(["eigentuemer", "mieter", "hausverwaltung"] as ReporterRole[]).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReporterRole(r)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      reporterRole === r
                        ? "border-amber-500 bg-amber-500 text-slate-950"
                        : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {roleLabels[r]}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="space-y-3">
            <input
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder={t("Ihr vollständiger Name *", "Your Full Name *")}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-500"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder={t("Ihre E-Mail-Adresse *", "Your Email Address *")}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-500"
              />
              <input
                type="tel"
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                placeholder={t("Handynummer *", "Mobile Number *")}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {error && <p className="text-sm text-rose-400">{error}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-700 px-5 py-4 text-sm font-semibold text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("Zurück", "Back")}
            </button>
            <button
              type="button"
              onClick={goToStep3}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-500 py-4 text-base font-extrabold text-slate-950 hover:bg-amber-400"
            >
              {t("Weiter zu Abtretung & Signatur", "Continue to Contract & Sign")}
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white">
              {t("3. Abtretungserklärung & E-Signatur", "3. Claim Assignment & E-Signature")}
            </h1>
            <p className="mt-1 text-sm text-emerald-300">
              {t(
                "Für Sie 0 € bei berechtigter Meldung (auch bei Leerfahrt).",
                "€0 cost for authorized reports (including empty runs)."
              )}
            </p>
          </div>

          {/* Summary Box */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-xs space-y-1.5">
            <div className="font-bold text-amber-400">
              {t("Zusammenfassung Ihrer Meldung", "Report Summary")}
            </div>
            <div className="text-white">
              <strong>{licensePlate}</strong> • {streetAddress} ({spotDescription}, {bezirk})
            </div>
            <div className="text-slate-400">
              {reporterName} ({roleLabels[reporterRole]}) • {reporterEmail} • {reporterPhone}
            </div>
            <div className="text-emerald-300">
              {2 + damagePhotos.length} {t("Beweisfotos inkl. GPS & Zeitstempel", "verified photos with GPS & timestamp")}
            </div>
          </div>

          {/* Contract Text Box */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-[11px] leading-relaxed text-slate-300 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <FileText className="h-3.5 w-3.5 text-amber-400" />
              {t("Vertragstext Abtretung (§ 398 BGB)", "Claim Assignment Contract (§ 398 BGB)")}
            </div>
            <p className="max-h-28 overflow-y-auto pr-1 text-slate-400">
              {ABTRETUNG_CONTRACT_TEXT_DE}
            </p>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={confirmedSignage}
              onChange={(e) => setConfirmedSignage(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-amber-500"
            />
            <span>
              {t(
                "Privatparkplatz ist sichtbar beschildert. Ich akzeptiere ",
                "Private signage is visible. I accept "
              )}
              <Link href="/agb" target="_blank" className="text-amber-400 underline">
                AGB
              </Link>
              ,{" "}
              <Link href="/widerrufsrecht" target="_blank" className="text-amber-400 underline">
                {t("Widerrufsrecht (§ 356 Abs. 4 BGB)", "Withdrawal")}
              </Link>{" "}
              &amp;{" "}
              <Link href="/datenschutz" target="_blank" className="text-amber-400 underline">
                {t("Datenschutz", "Privacy")}
              </Link>{" "}
              {t(
                "und trete den Anspruch (§ 398 BGB) an Erfüllung statt an SoS Abschlepp ab.",
                "and assign the claim (§ 398 BGB) in lieu of performance to SoS Abschlepp."
              )}
            </span>
          </label>

          {/* Mandatory Anti-False-Report Clause */}
          <label className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-100">
            <input
              type="checkbox"
              checked={truthfulDeclarationAccepted}
              onChange={(e) => setTruthfulDeclarationAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-rose-500"
            />
            <span>
              <strong className="inline-flex items-center gap-1 text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                {t("Schutz vor Falschmeldungen (§ 5 AGB):", "Anti-False-Report Protection (§ 5 AGB):")}
              </strong>{" "}
              {t(
                "Ich bestätige, dass ich berechtigt bin, das gemeldete Fahrzeug keine Parkerlaubnis besitzt und alle Angaben/Fotos (GPS & Zeitstempel) wahrheitsgemäß sind. Bei falscher Meldung übernehme ich die vollen Abschlepp-, Verwahr- und Rechtskosten.",
                "I confirm I am authorized, the vehicle has no permit, and all details/photos are truthful. I assume all towing and legal costs if the report is false."
              )}
            </span>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={sendCopyToReporter}
              onChange={(e) => setSendCopyToReporter(e.target.checked)}
              className="h-4 w-4 rounded accent-amber-500"
            />
            {t(
              `Bestätigungskopie an ${reporterEmail || "meine E-Mail"} senden`,
              `Send confirmation copy to ${reporterEmail || "my email"}`
            )}
          </label>

          <SignaturePad
            onChange={setSignature}
            label={t("Unterschrift mit Finger / Maus *", "Sign with Finger / Mouse *")}
            clearLabel={t("Neu", "Clear")}
          />

          {error && <p className="text-sm text-rose-400">{error}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-700 px-5 py-4 text-sm font-semibold text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-50 sm:py-4 sm:text-base"
            >
              <CheckCircle2 className="h-5 w-5" />
              {submitting
                ? t("Wird gesendet...", "Sending...")
                : t("Jetzt verbindlich melden (0 €)", "Submit Dispatch Order (€0)")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
