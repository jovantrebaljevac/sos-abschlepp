import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";

// Load sos-abschlepp-api/.env automatically if present (Node 20.12+/24 built-in + fallback)
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  } else {
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in process.env)) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
      }
    }
  }
}
import cors from "cors";
import {
  dataUrlToBuffer,
  getRelayConfig,
  sendOwnerEmail,
  sendOwnerSms,
  type AttachmentItem,
} from "./lib/notify.js";
import {
  findCaseByPlateOrId,
  forwardToTowingPartner,
  prepareHalterauskunft,
  recordSubmittedCase,
} from "./lib/integrations.js";
import {
  authenticateAccount,
  createPasswordResetCode,
  deleteAccount,
  registerAccount,
  resetPasswordWithCode,
} from "./lib/accounts.js";
import type {
  B2BLeadPayload,
  CaseReport,
  CaseReportPayload,
  EvidencePhoto,
  ObjectionPayload,
  PhotoMetadataItem,
  ReporterRole,
  SignatureAuditLog,
} from "./lib/types.js";

const app = express();
const PORT = Number(process.env.API_PORT || 4000);

app.use(cors());
app.use(express.json({ limit: "15mb" }));

function verifyPublicKey(headerVal: string | undefined): boolean {
  const provided = headerVal ?? "";
  const expected =
    process.env.PUBLIC_SERVICE_KEY || "sos-abschlepp-public-web-key-change-me";
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

function requirePublicKey(req: Request, res: Response, next: NextFunction) {
  if (!verifyPublicKey(req.header("x-public-key"))) {
    res.status(401).json({ error: "Unauthorized public service key" });
    return;
  }
  next();
}

function sha256Hex(buf: Buffer | string): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function makeCaseNumber(): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BER-${stamp}-${rand}`;
}

function isValidCoord(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

const ROLE_LABELS_DE: Record<ReporterRole, string> = {
  eigentuemer: "Eigentümer",
  mieter: "Mieter / Pächter",
  hausverwaltung: "Betreiber / Bevollmächtigter",
};

const KIND_LABELS_DE: Record<string, string> = {
  plate_closeup: "Nahaufnahme Fahrzeug & Kennzeichen",
  wide_front: "Vorne (Fahrzeug & Beschilderung)",
  wide_back: "Hinten (Fahrzeug & Parklinien)",
  wide_left: "Links (Fahrzeugseite)",
  wide_right: "Rechts (Fahrzeugseite & Umgebung)",
  wide_context: "Weitwinkel (Stellplatz / Beschilderung)",
  damage_optional: "Zusatzfoto / Vorschäden",
};

const STATUS_LABELS_DE: Record<string, string> = {
  submitted: "Meldung eingegangen & in Prüfung",
  dispatched: "Abschleppwagen unterwegs",
  in_storage: "Auf Verwahrhof abgestellt (abholbereit)",
  released: "Fahrzeug ausgelöst / abgeschlossen",
};

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "sos-abschlepp-api",
    mode: "email-sms-relay",
    emailMode: process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
      ? "smtp"
      : process.env.RESEND_API_KEY
      ? "resend"
      : "local-outbox",
    smsMode: process.env.SEVEN_IO_API_KEY ? "seven.io" : "console-preview",
  });
});

app.get("/public/info", requirePublicKey, (req, res) => {
  const cfg = getRelayConfig();
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (!q) {
    res.json({
      yardName: cfg.yardName,
      yardAddress: cfg.yardAddress,
      yardPhone: cfg.yardPhone,
      yardHours: cfg.yardHours,
      baseFeeEur: 265,
      dailyStorageEur: 22,
      paymentMethods: ["EC-/Girocard", "Kreditkarte", "Barzahlung", "Vorab-Überweisung"],
    });
    return;
  }

  const matched = findCaseByPlateOrId(q);
  const ort = typeof req.query.ort === "string" ? req.query.ort.trim().toLowerCase() : "";
  const ortMatches =
    !ort ||
    ort.includes("berlin") ||
    (matched &&
      (matched.bezirk.toLowerCase().includes(ort) ||
        matched.streetAddress.toLowerCase().includes(ort)));

  if (!matched || !ortMatches) {
    res.json({
      found: false,
      yardName: cfg.yardName,
      yardAddress: cfg.yardAddress,
      yardPhone: cfg.yardPhone,
      yardHours: cfg.yardHours,
      baseFeeEur: 265,
      dailyStorageEur: 22,
      paymentMethods: ["EC-/Girocard", "Kreditkarte", "Barzahlung", "Vorab-Überweisung"],
    });
    return;
  }

  res.json({
    found: true,
    caseNumber: matched.caseNumber,
    licensePlate: matched.licensePlate,
    status: matched.status,
    statusLabelDe: STATUS_LABELS_DE[matched.status] || matched.status,
    towedFromAddress: `${matched.streetAddress} (${matched.spotDescription})`,
    recordedAt: matched.createdAt,
    yardName: cfg.yardName,
    yardAddress: cfg.yardAddress,
    yardPhone: cfg.yardPhone,
    yardHours: cfg.yardHours,
    baseFeeEur: 265,
    dailyStorageEur: 22,
    paymentMethods: ["EC-/Girocard", "Kreditkarte", "Barzahlung", "Vorab-Überweisung"],
  });
});

app.post("/public/register", requirePublicKey, async (req, res) => {
  try {
    const body = req.body as {
      email?: string;
      password?: string;
      reporterName?: string;
      reporterPhone?: string;
      reporterRole?: ReporterRole;
      streetAddress?: string;
      spotDescription?: string;
      bezirk?: string;
    };

    const email = (body.email ?? "").trim();
    const password = body.password ?? "";
    const reporterName = (body.reporterName ?? "").trim();
    const reporterPhone = (body.reporterPhone ?? "").trim();
    const streetAddress = (body.streetAddress ?? "").trim();
    const bezirk = (body.bezirk ?? "Mitte").trim();
    const spotDescription = (body.spotDescription ?? "").trim() || `Berlin-${bezirk}`;
    const rawRole = String(body.reporterRole ?? "eigentuemer").toLowerCase();
    const reporterRole: ReporterRole =
      rawRole === "mieter"
        ? "mieter"
        : rawRole === "hausverwaltung" || rawRole === "betreiber"
        ? "hausverwaltung"
        : "eigentuemer";

    if (
      !email ||
      !password ||
      !reporterName ||
      !reporterPhone ||
      !streetAddress
    ) {
      res.status(400).json({
        error: "Bitte alle Pflichtfelder für die Registrierung ausfüllen.",
      });
      return;
    }

    const result = registerAccount({
      email,
      password,
      reporterName,
      reporterPhone,
      reporterRole,
      streetAddress,
      spotDescription,
      bezirk,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const acc = result.account;
    const ownerHtml = `
      <div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <h2 style="color:#f59e0b;margin-top:0;">Neues Nutzerkonto registriert (${escapeHtml(acc.accountId)})</h2>
        <p><strong>Name:</strong> ${escapeHtml(acc.reporterName)} (${escapeHtml(ROLE_LABELS_DE[acc.reporterRole])})</p>
        <p><strong>E-Mail:</strong> ${escapeHtml(acc.email)} • <strong>Tel:</strong> ${escapeHtml(acc.reporterPhone)}</p>
        <p><strong>Wohnort / Adresse:</strong> ${escapeHtml(acc.streetAddress)} (${escapeHtml(acc.spotDescription)}, Berlin-${escapeHtml(acc.bezirk)})</p>
      </div>
    `;

    await sendOwnerEmail({
      subject: `Neue App-Registrierung ${acc.accountId}: ${acc.reporterName} (${acc.bezirk})`,
      html: ownerHtml,
      text: `Neue Registrierung ${acc.accountId}: ${acc.reporterName} | ${acc.email} | ${acc.reporterPhone} | Wohnort: ${acc.streetAddress}`,
      previewName: acc.accountId,
    }).catch(() => {});

    const welcomeHtml = `
      <div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <h2 style="color:#f59e0b;margin-top:0;">Willkommen bei SoS Abschlepp!</h2>
        <p>Ihr Konto <strong>${escapeHtml(acc.accountId)}</strong> wurde erfolgreich aktiviert.</p>
        <p><strong>Registrierter Wohnort:</strong> ${escapeHtml(acc.streetAddress)} (${escapeHtml(acc.spotDescription)}, Berlin-${escapeHtml(acc.bezirk)})</p>
        <p>Ab sofort können Sie Falschparker direkt in 30 Sekunden per App melden. Alle künftigen Meldungen und § 398 BGB Abtretungs-PDFs erhalten Sie an diese E-Mail-Adresse.</p>
      </div>
    `;

    await sendOwnerEmail({
      toEmail: acc.email,
      subject: `Konto aktiviert (${acc.accountId}) — SoS Abschlepp`,
      html: welcomeHtml,
      text: `Ihr SoS Abschlepp Konto (${acc.accountId}) ist aktiv. Wohnort: ${acc.streetAddress} (${acc.spotDescription}).`,
      previewName: `${acc.accountId}-welcome`,
    }).catch(() => {});

    res.status(201).json({ ok: true, account: acc });
  } catch {
    res.status(500).json({ error: "Fehler bei der Registrierung." });
  }
});

app.post("/public/login", requirePublicKey, (req, res) => {
  const body = req.body as { email?: string; password?: string };
  const email = (body.email ?? "").trim();
  const password = body.password ?? "";
  if (!email || !password) {
    res.status(400).json({ error: "Bitte E-Mail und Passwort eingeben." });
    return;
  }

  const result = authenticateAccount(email, password);
  if (!result.ok) {
    res.status(401).json({ error: result.error });
    return;
  }

  res.json({ ok: true, account: result.account });
});

app.post("/public/forgot-password", requirePublicKey, async (req, res) => {
  try {
    const body = req.body as { email?: string };
    const email = (body.email ?? "").trim();
    if (!email) {
      res.status(400).json({ error: "Bitte E-Mail-Adresse eingeben." });
      return;
    }

    const created = createPasswordResetCode(email);
    if (!created.ok) {
      // Avoid enumerating users in production while confirming dispatch
      res.json({
        ok: true,
        message: "Falls ein Konto existiert, wurde ein 6-stelliger Reset-Code per E-Mail gesendet.",
      });
      return;
    }

    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:560px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <h2 style="color:#f59e0b;margin-top:0;">Passwort zurücksetzen — SoS Abschlepp</h2>
        <p>Ihr Bestätigungscode lautet:</p>
        <div style="font-size:28px;font-weight:800;letter-spacing:6px;font-family:monospace;color:#f59e0b;background:#1e293b;padding:14px 20px;border-radius:10px;display:inline-block;">
          ${escapeHtml(created.code)}
        </div>
        <p style="font-size:13px;color:#94a3b8;margin-top:14px;">Dieser Code ist 15 Minuten gültig.</p>
      </div>
    `;

    await sendOwnerEmail({
      toEmail: created.account.email,
      subject: `Reset-Code (${created.code}) — SoS Abschlepp`,
      html,
      text: `Ihr SoS Abschlepp Reset-Code lautet: ${created.code} (15 Minuten gültig).`,
      previewName: `RESET-${created.account.accountId}`,
    });

    res.json({
      ok: true,
      message: "Ein 6-stelliger Reset-Code wurde an Ihre E-Mail-Adresse gesendet.",
    });
  } catch {
    res.status(500).json({ error: "Fehler beim Senden des Reset-Codes." });
  }
});

app.post("/public/reset-password", requirePublicKey, (req, res) => {
  const body = req.body as { email?: string; code?: string; newPassword?: string };
  const email = (body.email ?? "").trim();
  const code = (body.code ?? "").trim();
  const newPassword = body.newPassword ?? "";

  if (!email || !code || !newPassword) {
    res.status(400).json({ error: "Bitte E-Mail, Code und neues Passwort eingeben." });
    return;
  }

  const result = resetPasswordWithCode(email, code, newPassword);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.json({ ok: true, account: result.account });
});

app.post("/public/delete-account", requirePublicKey, async (req, res) => {
  try {
    const body = req.body as { email?: string; accountId?: string };
    const email = (body.email ?? "").trim();
    const accountId = (body.accountId ?? "").trim();
    if (!email || !accountId) {
      res.status(400).json({ error: "E-Mail und Konto-ID erforderlich." });
      return;
    }

    const result = deleteAccount(email, accountId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    await sendOwnerEmail({
      toEmail: email,
      subject: `Konto gelöscht (${result.deletedAccountId}) — SoS Abschlepp`,
      html: `<div style="font-family:system-ui,sans-serif;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;"><h2 style="color:#f59e0b;">Konto gelöscht</h2><p>Ihr Konto <strong>${escapeHtml(result.deletedAccountId)}</strong> wurde gemäß DSGVO vollständig aus dem System entfernt.</p></div>`,
      text: `Ihr Konto ${result.deletedAccountId} wurde vollständig gelöscht.`,
      previewName: `DEL-${result.deletedAccountId}`,
    }).catch(() => {});

    res.json({ ok: true, deletedAccountId: result.deletedAccountId });
  } catch {
    res.status(500).json({ error: "Fehler beim Löschen des Kontos." });
  }
});

app.post("/public/objection", requirePublicKey, async (req, res) => {
  try {
    const body = req.body as Partial<ObjectionPayload>;
    const caseNumberOrPlate = (body.caseNumberOrPlate ?? "").trim().toUpperCase();
    const driverName = (body.driverName ?? "").trim();
    const driverEmail = (body.driverEmail ?? "").trim();
    const driverPhone = (body.driverPhone ?? "").trim();
    const reason = (body.reason ?? "").trim();

    if (!caseNumberOrPlate || !driverName || !driverEmail || !reason) {
      res.status(400).json({
        error: "Bitte Vorgangsnummer/Kennzeichen, Name, E-Mail und Begründung angeben.",
      });
      return;
    }

    const objectionId = `WDR-${Date.now().toString().slice(-6)}`;
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <h2 style="color:#f59e0b;margin-top:0;">Neuer Widerspruch (${escapeHtml(objectionId)})</h2>
        <p><strong>Vorgang / Kennzeichen:</strong> ${escapeHtml(caseNumberOrPlate)}</p>
        <p><strong>Fahrer / Halter:</strong> ${escapeHtml(driverName)} (${escapeHtml(driverEmail)}, ${escapeHtml(driverPhone || "-")})</p>
        <p><strong>Begründung:</strong><br/>${escapeHtml(reason)}</p>
      </div>
    `;

    await sendOwnerEmail({
      subject: `Widerspruch ${objectionId}: ${caseNumberOrPlate}`,
      html,
      text: `Widerspruch ${objectionId} zu ${caseNumberOrPlate} von ${driverName} (${driverEmail}): ${reason}`,
      previewName: objectionId,
    });

    await sendOwnerSms(
      `SoS Abschlepp Widerspruch ${objectionId} zu ${caseNumberOrPlate} von ${driverName}. Details im E-Mail-Postfach.`
    );

    res.status(201).json({
      ok: true,
      objectionId,
      message: "Widerspruch wurde registriert und an unsere Rechts-/Dispo-Prüfung weitergeleitet.",
    });
  } catch {
    res.status(500).json({ error: "Fehler beim Übermitteln des Widerspruchs." });
  }
});

app.post("/public/cases", requirePublicKey, async (req, res) => {
  try {
    const body = req.body as Partial<CaseReportPayload> & {
      customAddress?: string;
      customBezirk?: string;
    };

    const reporterName = (body.reporterName ?? "").trim();
    const reporterPhone = (body.reporterPhone ?? "").trim();
    const reporterEmail = (body.reporterEmail ?? "").trim();
    const rawRole = String(body.reporterRole ?? "eigentuemer").toLowerCase();
    const reporterRole: ReporterRole =
      rawRole === "mieter"
        ? "mieter"
        : rawRole === "hausverwaltung" || rawRole === "betreiber"
        ? "hausverwaltung"
        : "eigentuemer";
    const licensePlate = (body.licensePlate ?? "").trim().toUpperCase();
    const rawBody = body as { vehicleModel?: string; vehicleColor?: string };
    const vehicleDescription =
      [rawBody.vehicleModel?.trim(), rawBody.vehicleColor?.trim()]
        .filter(Boolean)
        .join(" • ") || (body.vehicleDescription ?? "PKW").trim();
    const streetAddress = (
      body.streetAddress ||
      body.customAddress ||
      "Berlin Privatgrundstück"
    ).trim();
    const spotDescription = (body.spotDescription ?? "Privatparkplatz").trim();
    const bezirk = (body.bezirk || body.customBezirk || "Berlin").trim();
    const violationNotes = (body.violationNotes ?? "").trim();
    const signature = body.assignmentSignatureDataUrl ?? "";
    const photos = Array.isArray(body.photos) ? body.photos.slice(0, 7) : [];
    const photoMetadata: PhotoMetadataItem[] = Array.isArray(body.photoMetadata)
      ? body.photoMetadata.slice(0, 7)
      : [];

    if (
      !reporterName ||
      !reporterPhone ||
      !reporterEmail ||
      !streetAddress ||
      !spotDescription ||
      !licensePlate ||
      !signature.startsWith("data:image/")
    ) {
      res.status(400).json({
        error: "Pflichtfelder (inkl. Adresse, Stellplatz, E-Mail, Kennzeichen & Unterschrift) fehlen.",
      });
      return;
    }

    if (body.truthfulDeclarationAccepted !== true) {
      res.status(400).json({
        error:
          "Bestätigung zur wahrheitsgemäßen Meldung & Haftung bei Falschmeldung fehlt.",
      });
      return;
    }

    if (photos.length < 2) {
      res.status(400).json({
        error:
          "Mindestens 2 Pflichtfotos (Nahaufnahme Kennzeichen + Weitwinkel Stellplatz/Beschilderung) erforderlich.",
      });
      return;
    }

    if (photoMetadata.length !== photos.length) {
      res.status(400).json({
        error:
          "Pflicht-Metadaten (GPS-Koordinaten & Zeitstempel) fehlen auf mindestens einem Foto.",
      });
      return;
    }

    for (let i = 0; i < photoMetadata.length; i++) {
      const m = photoMetadata[i];
      if (
        !m ||
        typeof m.capturedAt !== "string" ||
        Number.isNaN(Date.parse(m.capturedAt)) ||
        !isValidCoord(m.gpsLat, m.gpsLng)
      ) {
        res.status(400).json({
          error: `Foto ${i + 1} enthält keine gültigen GPS-Koordinaten oder keinen Zeitstempel.`,
        });
        return;
      }
    }

    const hasTopGps =
      isValidCoord(body.gpsLat, body.gpsLng) &&
      typeof body.gpsLat === "number" &&
      typeof body.gpsLng === "number";
    const primaryLat: number = hasTopGps ? body.gpsLat! : photoMetadata[0].gpsLat;
    const primaryLng: number = hasTopGps ? body.gpsLng! : photoMetadata[0].gpsLng;
    const primaryAcc =
      typeof body.gpsAccuracyM === "number"
        ? body.gpsAccuracyM
        : photoMetadata[0].gpsAccuracyM;

    if (!isValidCoord(primaryLat, primaryLng)) {
      res.status(400).json({
        error: "Gültiger GPS-Standort ist für die Meldung verpflichtend.",
      });
      return;
    }

    const caseNumber = makeCaseNumber();
    const serverNow = new Date();
    const nowDe = serverNow.toLocaleString("de-DE", {
      timeZone: "Europe/Berlin",
    });
    const mapsQuery = `${primaryLat.toFixed(6)},${primaryLng.toFixed(6)}`;
    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      mapsQuery
    )}`;

    const attachments: AttachmentItem[] = [];
    const inlinePhotoHtml: string[] = [];
    const metadataTextLines: string[] = [];
    const evidencePhotos: EvidencePhoto[] = [];

    photos.forEach((p, idx) => {
      const decoded = dataUrlToBuffer(p);
      if (!decoded) return;
      const hash = sha256Hex(decoded.buffer);
      const meta = photoMetadata[idx];
      const kind =
        meta.kind ||
        (idx === 0
          ? "plate_closeup"
          : idx === 1
          ? "wide_context"
          : "damage_optional");
      const kindLabel = KIND_LABELS_DE[kind] || kind;
      const capturedDe = new Date(meta.capturedAt).toLocaleString("de-DE", {
        timeZone: "Europe/Berlin",
      });
      const accStr =
        typeof meta.gpsAccuracyM === "number"
          ? ` (±${Math.round(meta.gpsAccuracyM)} m)`
          : "";
      const photoMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${meta.gpsLat.toFixed(6)},${meta.gpsLng.toFixed(6)}`
      )}`;
      const cid = `photo${idx + 1}`;

      evidencePhotos.push({
        id: `${caseNumber}-P${idx + 1}`,
        kind,
        capturedAt: meta.capturedAt,
        gpsLat: meta.gpsLat,
        gpsLng: meta.gpsLng,
        gpsAccuracyM: meta.gpsAccuracyM,
        source: meta.source || "verified",
        sha256Hash: hash,
      });

      attachments.push({
        filename: `${caseNumber}-foto-${idx + 1}-${kind}.${decoded.ext}`,
        content: decoded.buffer,
        contentType: decoded.mime,
        cid,
      });

      inlinePhotoHtml.push(
        `<div style="margin-bottom:16px;background:#1e293b;padding:12px;border-radius:10px;">
          <div style="font-size:12px;font-weight:700;color:#f59e0b;margin-bottom:6px;">${idx + 1}. ${escapeHtml(kindLabel)}</div>
          <img src="cid:${cid}" alt="Foto ${idx + 1}" width="460" style="width:100%;max-width:460px;height:auto;border-radius:8px;border:1px solid #334155;display:block;" />
          <div style="font-family:monospace;font-size:12px;color:#e2e8f0;margin-top:8px;">
            <strong>Zeitstempel:</strong> ${escapeHtml(capturedDe)} (${escapeHtml(meta.capturedAt)})<br/>
            <strong>GPS:</strong> ${meta.gpsLat.toFixed(6)}, ${meta.gpsLng.toFixed(6)}${escapeHtml(accStr)} • <a href="${photoMapsUrl}" style="color:#f59e0b;">Karte</a><br/>
            <strong>Quelle:</strong> ${escapeHtml(meta.source || "verified")}
          </div>
          <div style="font-family:monospace;font-size:11px;color:#94a3b8;margin-top:4px;">SHA-256: ${hash}</div>
        </div>`
      );
      metadataTextLines.push(
        `Foto ${idx + 1} (${kindLabel}): ${capturedDe} | GPS ${meta.gpsLat.toFixed(6)},${meta.gpsLng.toFixed(6)}${accStr} | SHA-256: ${hash}`
      );
    });

    const sigDecoded = dataUrlToBuffer(signature);
    const sigHash = sha256Hex(sigDecoded ? sigDecoded.buffer : signature);
    if (sigDecoded) {
      attachments.push({
        filename: `${caseNumber}-abtretung-unterschrift.${sigDecoded.ext}`,
        content: sigDecoded.buffer,
        contentType: sigDecoded.mime,
        cid: "signature1",
      });
    }

    const clientIp =
      String(req.header("x-forwarded-for") || req.socket.remoteAddress || "unknown");
    const clauseVersion = body.falseReportClauseVersion || "2026-v2";
    const contractVersion = body.contractVersion || "Abtretung-398-BGB-2026-v2";
    const signedAt =
      body.signedAt && !Number.isNaN(Date.parse(body.signedAt))
        ? body.signedAt
        : serverNow.toISOString();

    const auditLog: SignatureAuditLog = {
      signedAt,
      contractVersion,
      ipAddress: clientIp,
      signatureSha256: sigHash,
      truthfulDeclarationAccepted: true,
      falseReportClauseVersion: clauseVersion,
    };

    const dispatch = await forwardToTowingPartner({
      caseNumber,
      licensePlate,
      pickupAddress: streetAddress,
      spotDescription,
      bezirk,
      gpsLat: primaryLat,
      gpsLng: primaryLng,
    });

    const halterauskunft = prepareHalterauskunft({
      caseNumber,
      licensePlate,
    });

    const storedCase: CaseReport = {
      id: caseNumber,
      caseNumber,
      streetAddress,
      spotDescription,
      bezirk,
      reporterRole,
      reporterName,
      reporterPhone,
      reporterEmail,
      licensePlate,
      vehicleDescription,
      violationNotes,
      photos: evidencePhotos,
      auditLog,
      dispatch,
      halterauskunft,
      status: "submitted",
      createdAt: serverNow.toISOString(),
    };
    recordSubmittedCase(storedCase);

    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <div style="font-size:12px;font-weight:700;color:#f59e0b;text-transform:uppercase;letter-spacing:1px;">
          SoS Abschlepp • Neue Falschparker-Meldung
        </div>
        <h1 style="margin:6px 0 4px;font-size:28px;font-family:monospace;">${escapeHtml(licensePlate)}</h1>
        <div style="color:#94a3b8;font-size:14px;margin-bottom:20px;">${escapeHtml(caseNumber)} • Eingang: ${escapeHtml(nowDe)}</div>

        <table style="width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px;overflow:hidden;font-size:14px;">
          <tr><td style="padding:10px 14px;color:#94a3b8;">Adresse</td><td style="padding:10px 14px;font-weight:700;">${escapeHtml(streetAddress)} (${escapeHtml(bezirk)})</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Stellplatz / Ort</td><td style="padding:10px 14px;">${escapeHtml(spotDescription)}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Verifiziertes GPS</td><td style="padding:10px 14px;font-family:monospace;">${primaryLat.toFixed(6)}, ${primaryLng.toFixed(6)}${typeof primaryAcc === "number" ? ` (±${Math.round(primaryAcc)} m)` : ""}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Fahrzeug</td><td style="padding:10px 14px;">${escapeHtml(vehicleDescription)}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Situation</td><td style="padding:10px 14px;">${escapeHtml(violationNotes || "-")}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Auftraggeber (${escapeHtml(ROLE_LABELS_DE[reporterRole])})</td><td style="padding:10px 14px;">${escapeHtml(reporterName)} • ${escapeHtml(reporterEmail)} • <a href="tel:${escapeHtml(reporterPhone)}" style="color:#f59e0b;">${escapeHtml(reporterPhone)}</a></td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Audit-Log Signatur</td><td style="padding:10px 14px;color:#34d399;font-size:12px;font-family:monospace;">Vertrag: ${escapeHtml(contractVersion)} • Falschmeldung: ${escapeHtml(clauseVersion)} • Zeit: ${escapeHtml(signedAt)} • IP: ${escapeHtml(clientIp)} • SHA256: ${sigHash.slice(0, 16)}…</td></tr>
        </table>

        <div style="margin:18px 0;">
          <a href="${googleMapsUrl}" style="display:inline-block;background:#f59e0b;color:#0f172a;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:800;font-size:14px;">
            Google Maps GPS-Navigation öffnen
          </a>
        </div>

        <h3 style="margin:20px 0 8px;font-size:15px;">Abtretungserklärung (§ 398 BGB) — Unterschrift</h3>
        <div style="background:#ffffff;padding:10px;border-radius:8px;display:inline-block;">
          <img src="cid:signature1" alt="Unterschrift" width="240" style="width:240px;max-width:100%;height:auto;display:block;" />
        </div>

        <h3 style="margin:20px 0 10px;font-size:15px;">Beweisfotos inkl. GPS &amp; Zeitstempel</h3>
        ${inlinePhotoHtml.join("")}
      </div>
    `;

    const text = [
      `Neue Falschparker-Meldung ${caseNumber}`,
      `Kennzeichen: ${licensePlate}`,
      `Fahrzeug: ${vehicleDescription}`,
      `Adresse: ${streetAddress} (${bezirk}) • Stellplatz: ${spotDescription}`,
      `GPS: ${primaryLat.toFixed(6)}, ${primaryLng.toFixed(6)}`,
      `Situation: ${violationNotes || "-"}`,
      `Melder (${ROLE_LABELS_DE[reporterRole]}): ${reporterName} (${reporterEmail}, ${reporterPhone})`,
      `Audit-Log: ${contractVersion} | Falschmeldung: ${clauseVersion} | IP: ${clientIp} | SignedAt: ${signedAt}`,
      ...metadataTextLines,
      `Google Maps: ${googleMapsUrl}`,
    ].join("\n");

    const delivery = await sendOwnerEmail({
      subject: `Neue Meldung ${caseNumber}: ${licensePlate} (${bezirk})`,
      html,
      text,
      attachments,
      previewName: caseNumber,
    });

    let copyDeliveredVia: string | undefined;
    if (body.sendCopyToReporter && reporterEmail) {
      const reporterHtml = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <div style="font-size:12px;font-weight:700;color:#10b981;text-transform:uppercase;letter-spacing:1px;">
          SoS Abschlepp • Eingangsbestätigung für Ihre Unterlagen
        </div>
        <h1 style="margin:6px 0 4px;font-size:26px;font-family:monospace;">${escapeHtml(licensePlate)}</h1>
        <div style="color:#94a3b8;font-size:14px;margin-bottom:20px;">Vorgang ${escapeHtml(caseNumber)} • Eingang: ${escapeHtml(nowDe)}</div>

        <p style="font-size:14px;line-height:1.5;color:#cbd5e1;margin:0 0 16px;">
          Vielen Dank, ${escapeHtml(reporterName)}. Ihre Falschparker-Meldung ist eingegangen und wurde an unsere Berliner Disposition weitergeleitet. Bei berechtigter Beauftragung bleibt der Einsatz für Sie kostenfrei (0 € Kostenrisiko).
        </p>

        <table style="width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px;overflow:hidden;font-size:14px;">
          <tr><td style="padding:10px 14px;color:#94a3b8;">Einsatzort</td><td style="padding:10px 14px;font-weight:700;">${escapeHtml(streetAddress)} (${escapeHtml(bezirk)})</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Stellplatz / Ort</td><td style="padding:10px 14px;">${escapeHtml(spotDescription)}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Fahrzeug</td><td style="padding:10px 14px;">${escapeHtml(vehicleDescription)}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Situation</td><td style="padding:10px 14px;">${escapeHtml(violationNotes || "-")}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Status / Rolle</td><td style="padding:10px 14px;">${escapeHtml(ROLE_LABELS_DE[reporterRole])}</td></tr>
          <tr><td style="padding:10px 14px;color:#94a3b8;">Abtretung &amp; Signatur</td><td style="padding:10px 14px;color:#34d399;font-size:12px;font-family:monospace;">Vertrag: ${escapeHtml(contractVersion)} • Falschmeldungsklausel: ${escapeHtml(clauseVersion)} • Zeit: ${escapeHtml(signedAt)}</td></tr>
        </table>

        <h3 style="margin:20px 0 8px;font-size:15px;">Ihre digitale Unterschrift (§ 398 BGB Abtretungserklärung)</h3>
        <div style="background:#ffffff;padding:10px;border-radius:8px;display:inline-block;">
          <img src="cid:signature1" alt="Ihre Unterschrift" width="240" style="width:240px;max-width:100%;height:auto;display:block;" />
        </div>

        <h3 style="margin:20px 0 10px;font-size:15px;">Ihre übermittelten Beweisfotos</h3>
        ${inlinePhotoHtml.join("")}

        <div style="margin-top:20px;padding-top:14px;border-top:1px solid #1e293b;font-size:12px;color:#94a3b8;">
          SoS Abschlepp Berlin • Automatische Kopie Ihrer Meldung (${escapeHtml(caseNumber)}). Die vollständige PDF-Vertragsbestätigung können Sie jederzeit in der App bzw. auf der Bestätigungsseite herunterladen.
        </div>
      </div>
    `;

      const reporterText = [
        `Eingangsbestätigung Ihrer Meldung ${caseNumber} — SoS Abschlepp`,
        `Kennzeichen: ${licensePlate}`,
        `Fahrzeug: ${vehicleDescription}`,
        `Einsatzort: ${streetAddress} (${bezirk}) • Stellplatz: ${spotDescription}`,
        `Situation: ${violationNotes || "-"}`,
        `Melder-Status: ${ROLE_LABELS_DE[reporterRole]}`,
        `Abtretungsvertrag: ${contractVersion} | Falschmeldungsklausel: ${clauseVersion} | Zeitstempel: ${signedAt}`,
        ...metadataTextLines,
        `Hinweis: Bei berechtigter Beauftragung bleibt der Einsatz für Sie kostenfrei (0 EUR Kostenrisiko).`,
      ].join("\n");

      const copyRes = await sendOwnerEmail({
        toEmail: reporterEmail,
        subject: `Bestätigung Ihrer Meldung ${caseNumber} (${licensePlate}) — SoS Abschlepp`,
        html: reporterHtml,
        text: reporterText,
        attachments,
        previewName: `${caseNumber}-kopie`,
      }).catch(() => null);
      copyDeliveredVia = copyRes?.deliveredVia;
    }

    await sendOwnerSms(
      `SoS Abschlepp ${caseNumber}: ${licensePlate} in ${streetAddress} (${spotDescription}, ${bezirk}). GPS: ${primaryLat.toFixed(5)},${primaryLng.toFixed(5)}. Tel: ${reporterPhone}.`
    );

    res.status(201).json({
      case: {
        id: caseNumber,
        caseNumber,
        status: "submitted",
        googleMapsUrl,
        deliveredVia: delivery.deliveredVia,
        copyDeliveredVia,
        auditLog,
        dispatch,
        halterauskunft,
      },
    });
  } catch (err) {
    console.error("Error relaying case:", err);
    res.status(500).json({ error: "Fehler beim Weiterleiten der Meldung." });
  }
});

app.post("/public/b2b", requirePublicKey, async (req, res) => {
  try {
    const body = req.body as Partial<B2BLeadPayload>;
    const companyName = (body.companyName ?? "").trim();
    const contactName = (body.contactName ?? "").trim();
    const email = (body.email ?? "").trim();
    const phone = (body.phone ?? "").trim();
    const type = (body.type ?? "hausverwaltung").trim();
    const estimatedSpots = Number(body.estimatedSpots) || 10;
    const bezirk = (body.bezirk ?? "Berlin").trim();
    const wantsSignage = Boolean(body.wantsSignagePackage);
    const notes = (body.notes ?? "").trim();

    if (!companyName || !email) {
      res
        .status(400)
        .json({ error: "Firmenname und E-Mail sind erforderlich." });
      return;
    }

    const leadId = `B2B-${Date.now()}`;
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <h2 style="color:#f59e0b;margin-top:0;">Neue B2B-Anfrage: ${escapeHtml(companyName)}</h2>
        <p><strong>Kontakt:</strong> ${escapeHtml(contactName)} (${escapeHtml(email)}, ${escapeHtml(phone)})</p>
        <p><strong>Typ:</strong> ${escapeHtml(type)} • <strong>Stellplätze:</strong> ~${estimatedSpots} • <strong>Bezirk:</strong> ${escapeHtml(bezirk)}</p>
        <p><strong>Beschilderungs-Paket:</strong> ${wantsSignage ? "Ja" : "Nein"}</p>
        <p><strong>Hinweise:</strong> ${escapeHtml(notes || "-")}</p>
      </div>
    `;
    const text = `Neue B2B-Anfrage: ${companyName} | ${contactName} (${email}, ${phone}) | ~${estimatedSpots} Plätze in ${bezirk}`;

    await sendOwnerEmail({
      subject: `Neue B2B-Anfrage: ${companyName} (~${estimatedSpots} Plätze)`,
      html,
      text,
      previewName: leadId,
    });

    await sendOwnerSms(
      `Neue B2B-Anfrage: ${companyName} (~${estimatedSpots} Plätze, ${bezirk}). Kontakt: ${email}`
    );

    res.status(201).json({ ok: true, leadId });
  } catch {
    res.status(500).json({ error: "Fehler beim Senden der B2B-Anfrage." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`SoS Abschlepp Email+SMS Relay API running on http://0.0.0.0:${PORT}`);
});
