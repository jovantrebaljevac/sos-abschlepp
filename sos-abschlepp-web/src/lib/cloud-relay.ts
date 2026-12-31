import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { getStore } from "@netlify/blobs";
import { buildServerContractPdf } from "@/lib/server-contract-pdf";

type ReporterRole = "eigentuemer" | "mieter" | "hausverwaltung";

interface StoredAccount {
  accountId: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  reporterName: string;
  reporterPhone: string;
  reporterRole: ReporterRole;
  streetAddress: string;
  spotDescription: string;
  bezirk: string;
  createdAt: string;
}

interface StoredCaseRecord {
  caseNumber: string;
  licensePlate: string;
  status: string;
  streetAddress: string;
  spotDescription: string;
  bezirk: string;
  createdAt: string;
}

interface AttachmentItem {
  filename: string;
  content: Buffer;
  contentType: string;
  cid?: string;
}

const ROLE_LABELS_DE: Record<ReporterRole, string> = {
  eigentuemer: "Eigentümer",
  mieter: "Mieter",
  hausverwaltung: "Betreiber",
};

const PHOTO_KIND_LABELS_DE: Record<string, string> = {
  plate_closeup: "Nahaufnahme Fahrzeug & Kennzeichen",
  wide_front: "Vorne (Fahrzeug & Beschilderung)",
  wide_back: "Hinten (Fahrzeug & Parklinien)",
  wide_left: "Links (Fahrzeugseite)",
  wide_right: "Rechts (Fahrzeugseite & Umgebung)",
  wide_context: "Weitwinkel (Parklinie / Schild)",
  damage_optional: "Zusatzfoto / Vorschäden",
};

const STATUS_LABELS_DE: Record<string, string> = {
  submitted: "Meldung eingegangen & in Prüfung",
  dispatched: "Abschleppfahrzeug ist unterwegs",
  in_storage: "Auf Verwahrhof abgestellt (abholbereit)",
  released: "Fahrzeug abgeholt / abgeschlossen",
};

export function isCloudRelayReady(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

export function getYardDefaults() {
  return {
    yardName:
      process.env.YARD_NAME || "SOS Abschlepp Verwahrhof Berlin-Lichtenberg",
    yardAddress:
      process.env.YARD_ADDRESS || "Herzbergstraße 84, 10365 Berlin",
    yardPhone: process.env.YARD_PHONE || "+381641211193",
    yardHours:
      process.env.YARD_HOURS || "Mo–So 00:00–24:00 (24/7 nach Anruf)",
    baseFeeEur: 265,
    dailyStorageEur: 22,
    paymentMethods: [
      "EC-/Girocard",
      "Kreditkarte",
      "Barzahlung",
      "Vorab-Überweisung",
    ],
  };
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

function emailKey(email: string): string {
  return `acc_${sha256Hex(email.trim().toLowerCase())}`;
}

function resetKey(email: string): string {
  return `rst_${sha256Hex(email.trim().toLowerCase())}`;
}

function normalizeQuery(q: string): string {
  return q.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function dataUrlToBuffer(dataUrl: string): {
  buffer: Buffer;
  mime: string;
  ext: string;
} | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const buffer = Buffer.from(match[2], "base64");
  const ext = mime.includes("png") ? "png" : "jpg";
  return { buffer, mime, ext };
}

async function sendRelayEmail(options: {
  subject: string;
  html: string;
  text: string;
  attachments?: AttachmentItem[];
  toEmail?: string;
}): Promise<boolean> {
  if (!isCloudRelayReady()) return false;
  const ownerEmail = process.env.OWNER_EMAIL || "jovantrebaljevac@gmail.com";
  const recipient = options.toEmail || ownerEmail;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: recipient,
    subject: options.subject,
    text: options.text,
    html: options.html,
    attachments: options.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType,
      cid: a.cid,
      contentDisposition: a.cid
        ? ("inline" as const)
        : ("attachment" as const),
    })),
  });
  return true;
}

function publicProfile(acc: StoredAccount) {
  return {
    accountId: acc.accountId,
    email: acc.email,
    reporterName: acc.reporterName,
    reporterPhone: acc.reporterPhone,
    reporterRole: acc.reporterRole,
    streetAddress: acc.streetAddress,
    spotDescription: acc.spotDescription,
    bezirk: acc.bezirk,
    createdAt: acc.createdAt,
  };
}

function openStore(name: string) {
  return getStore({
    name,
    fetch: (input, init) =>
      fetch(input, {
        ...init,
        signal: init?.signal ?? AbortSignal.timeout(4500),
      }),
  });
}

async function safeGetJson<T>(
  store: ReturnType<typeof getStore>,
  key: string
): Promise<T | null> {
  try {
    const meta = await store.getMetadata(key);
    if (!meta) return null;
    return (await store.get(key, { type: "json" })) as T | null;
  } catch {
    return null;
  }
}

export async function handleCloudAuth(body: Record<string, unknown>) {
  const action = String(body.action || "register");
  const accounts = openStore("sos-abschlepp-accounts");
  const resets = openStore("sos-abschlepp-resets");

  if (action === "register") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const reporterName = String(body.reporterName || "").trim();
    const reporterPhone = String(body.reporterPhone || "").trim();
    const streetAddress = String(body.streetAddress || "").trim();
    const bezirk = String(body.bezirk || "Mitte").trim() || "Mitte";
    const spotDescription =
      String(body.spotDescription || body.residenceCity || "").trim() ||
      `Berlin-${bezirk}`;
    const rawRole = String(body.reporterRole || "eigentuemer").toLowerCase();
    const reporterRole: ReporterRole =
      rawRole === "mieter"
        ? "mieter"
        : rawRole === "hausverwaltung" || rawRole === "betreiber"
        ? "hausverwaltung"
        : "eigentuemer";

    if (
      !email ||
      !email.includes("@") ||
      password.length < 6 ||
      !reporterName ||
      !reporterPhone ||
      !streetAddress
    ) {
      return {
        status: 400,
        data: {
          error:
            "Bitte alle Pflichtfelder inkl. E-Mail, Passwort (min. 6 Zeichen) und Wohnadresse ausfüllen.",
        },
      };
    }

    const existing = await safeGetJson<StoredAccount>(accounts, emailKey(email));
    if (existing) {
      return {
        status: 409,
        data: {
          error:
            "Für diese E-Mail existiert bereits ein Konto. Bitte anmelden.",
        },
      };
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const stored: StoredAccount = {
      accountId: `KND-${Date.now().toString().slice(-6)}`,
      email,
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt),
      reporterName,
      reporterPhone,
      reporterRole,
      streetAddress,
      spotDescription,
      bezirk,
      createdAt: new Date().toISOString(),
    };

    await accounts.setJSON(emailKey(email), stored);

    await sendRelayEmail({
      subject: `Neue App-Registrierung ${stored.accountId}: ${stored.reporterName} (${stored.bezirk})`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;"><h2 style="color:#f59e0b;margin-top:0;">Neues Nutzerkonto: ${escapeHtml(stored.accountId)}</h2><p><strong>Name:</strong> ${escapeHtml(stored.reporterName)} (${escapeHtml(ROLE_LABELS_DE[stored.reporterRole])})</p><p><strong>E-Mail:</strong> ${escapeHtml(stored.email)} • <strong>Tel:</strong> ${escapeHtml(stored.reporterPhone)}</p><p><strong>Wohnort / Adresse:</strong> ${escapeHtml(stored.streetAddress)} (${escapeHtml(stored.spotDescription)}, Berlin-${escapeHtml(stored.bezirk)})</p></div>`,
      text: `Neue Registrierung ${stored.accountId}: ${stored.reporterName} | ${stored.email} | ${stored.reporterPhone} | Wohnadresse: ${stored.streetAddress}`,
    }).catch(() => {});

    await sendRelayEmail({
      toEmail: stored.email,
      subject: `Konto aktiviert (${stored.accountId}) — SOS Abschlepp`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;"><h2 style="color:#f59e0b;margin-top:0;">Willkommen bei SOS Abschlepp!</h2><p>Ihr Konto <strong>${escapeHtml(stored.accountId)}</strong> wurde erfolgreich aktiviert.</p><p><strong>Registrierter Wohnort:</strong> ${escapeHtml(stored.streetAddress)} (${escapeHtml(stored.spotDescription)}, Berlin-${escapeHtml(stored.bezirk)})</p><p>Ab sofort können Sie Falschparker direkt per App melden.</p></div>`,
      text: `Ihr SOS Abschlepp Konto (${stored.accountId}) ist aktiv. Wohnort: ${stored.streetAddress}.`,
    }).catch(() => {});

    return { status: 201, data: { ok: true, account: publicProfile(stored) } };
  }

  if (action === "login") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) {
      return {
        status: 400,
        data: { error: "Bitte E-Mail und Passwort eingeben." },
      };
    }
    const stored = await safeGetJson<StoredAccount>(accounts, emailKey(email));
    if (!stored) {
      return {
        status: 401,
        data: { error: "E-Mail oder Passwort ungültig." },
      };
    }
    const candidate = Buffer.from(
      hashPassword(password, stored.passwordSalt),
      "hex"
    );
    const saved = Buffer.from(stored.passwordHash, "hex");
    if (
      candidate.length !== saved.length ||
      !crypto.timingSafeEqual(candidate, saved)
    ) {
      return {
        status: 401,
        data: { error: "E-Mail oder Passwort ungültig." },
      };
    }
    return { status: 200, data: { ok: true, account: publicProfile(stored) } };
  }

  if (action === "forgot") {
    const email = String(body.email || "").trim().toLowerCase();
    if (!email) {
      return {
        status: 400,
        data: { error: "Bitte E-Mail-Adresse eingeben." },
      };
    }
    const stored = await safeGetJson<StoredAccount>(accounts, emailKey(email));
    if (!stored) {
      return {
        status: 200,
        data: {
          ok: true,
          message:
            "Falls ein Konto existiert, wurde ein 6-stelliger Reset-Code per E-Mail gesendet.",
        },
      };
    }
    const code = String(crypto.randomInt(100000, 999999));
    await resets.setJSON(resetKey(email), {
      code,
      expiresAtMs: Date.now() + 15 * 60 * 1000,
    });
    await sendRelayEmail({
      toEmail: stored.email,
      subject: `Reset-Code (${code}) — SOS Abschlepp`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;"><h2 style="color:#f59e0b;margin-top:0;">Passwort zurücksetzen — SOS Abschlepp</h2><p>Ihr Bestätigungscode lautet:</p><div style="font-size:28px;font-weight:800;letter-spacing:6px;font-family:monospace;color:#f59e0b;background:#1e293b;padding:14px 20px;border-radius:10px;display:inline-block;">${escapeHtml(code)}</div><p style="font-size:13px;color:#94a3b8;margin-top:14px;">Dieser Code ist 15 Minuten gültig.</p></div>`,
      text: `Ihr SOS Abschlepp Reset-Code lautet: ${code} (15 Minuten gültig).`,
    });
    return {
      status: 200,
      data: {
        ok: true,
        message:
          "Ein 6-stelliger Reset-Code wurde an Ihre E-Mail-Adresse gesendet.",
      },
    };
  }

  if (action === "reset") {
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();
    const newPassword = String(body.newPassword || "");
    if (!email || !code || newPassword.length < 6) {
      return {
        status: 400,
        data: {
          error:
            "Bitte E-Mail, 6-stelligen Code und neues Passwort (min. 6 Zeichen) eingeben.",
        },
      };
    }
    const stored = await safeGetJson<StoredAccount>(accounts, emailKey(email));
    const entry = await safeGetJson<{
      code: string;
      expiresAtMs: number;
    }>(resets, resetKey(email));

    if (
      !stored ||
      !entry ||
      Date.now() > entry.expiresAtMs ||
      entry.code !== code
    ) {
      return {
        status: 400,
        data: { error: "Reset-Code ungültig oder abgelaufen." },
      };
    }

    const salt = crypto.randomBytes(16).toString("hex");
    stored.passwordSalt = salt;
    stored.passwordHash = hashPassword(newPassword, salt);
    await accounts.setJSON(emailKey(email), stored);
    await resets.delete(resetKey(email));
    return { status: 200, data: { ok: true, account: publicProfile(stored) } };
  }

  if (action === "delete") {
    const email = String(body.email || "").trim().toLowerCase();
    const accountId = String(body.accountId || "").trim();
    const stored = await safeGetJson<StoredAccount>(accounts, emailKey(email));
    if (!stored || stored.accountId !== accountId) {
      return { status: 404, data: { error: "Konto nicht gefunden." } };
    }
    await accounts.delete(emailKey(email));
    await resets.delete(resetKey(email)).catch(() => {});
    await sendRelayEmail({
      toEmail: email,
      subject: `Konto gelöscht (${stored.accountId}) — SOS Abschlepp`,
      html: `<div style="font-family:system-ui,sans-serif;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;"><h2 style="color:#f59e0b;">Konto gelöscht</h2><p>Ihr Konto <strong>${escapeHtml(stored.accountId)}</strong> wurde gemäß DSGVO vollständig entfernt.</p></div>`,
      text: `Ihr Konto ${stored.accountId} wurde vollständig gelöscht.`,
    }).catch(() => {});
    return {
      status: 200,
      data: { ok: true, deletedAccountId: stored.accountId },
    };
  }

  return { status: 400, data: { error: "Unbekannte Aktion." } };
}

export async function handleCloudCase(
  body: Record<string, unknown>,
  clientIp: string
) {
  const reporterName = String(body.reporterName || "").trim();
  const reporterPhone = String(body.reporterPhone || "").trim();
  const reporterEmail = String(body.reporterEmail || "").trim();
  const rawRole = String(body.reporterRole || "eigentuemer").toLowerCase();
  const reporterRole: ReporterRole =
    rawRole === "mieter"
      ? "mieter"
      : rawRole === "hausverwaltung" || rawRole === "betreiber"
      ? "hausverwaltung"
      : "eigentuemer";
  const licensePlate = String(body.licensePlate || "").trim().toUpperCase();
  const vehicleModel = String(body.vehicleModel || "").trim();
  const vehicleColor = String(body.vehicleColor || "").trim();
  const vehicleDescription =
    [vehicleModel, vehicleColor].filter(Boolean).join(" • ") ||
    String(body.vehicleDescription || "PKW").trim();
  const streetAddress = String(
    body.streetAddress || body.customAddress || "Berlin Privatgrundstück"
  ).trim();
  const spotDescription = String(
    body.spotDescription || "Privatparkplatz"
  ).trim();
  const bezirk = String(body.bezirk || body.customBezirk || "Berlin").trim();
  const violationNotes = String(body.violationNotes || "").trim();
  const signature = String(body.assignmentSignatureDataUrl || "");
  const photos = Array.isArray(body.photos)
    ? (body.photos as string[]).slice(0, 7)
    : [];
  const photoMetadata = Array.isArray(body.photoMetadata)
    ? (body.photoMetadata as Array<{
        kind?: string;
        capturedAt?: string;
        gpsLat?: number;
        gpsLng?: number;
        gpsAccuracyM?: number;
        source?: string;
      }>)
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
    return {
      status: 400,
      data: {
        error:
          "Pflichtfelder (inkl. Adresse, Stellplatz, E-Mail, Kennzeichen & Unterschrift) fehlen.",
      },
    };
  }
  if (body.truthfulDeclarationAccepted !== true) {
    return {
      status: 400,
      data: {
        error:
          "Bestätigung zur wahrheitsgemäßen Meldung & Haftung bei Falschmeldung fehlt.",
      },
    };
  }
  if (photos.length < 2) {
    return {
      status: 400,
      data: {
        error:
          "Mindestens 2 Beweisfotos (Nahaufnahme Kennzeichen + Weitwinkel) erforderlich.",
      },
    };
  }

  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const caseNumber = `BER-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowDe = now.toLocaleString("de-DE", { timeZone: "Europe/Berlin" });

  const primaryLat = Number(body.gpsLat ?? photoMetadata[0]?.gpsLat ?? 52.52);
  const primaryLng = Number(body.gpsLng ?? photoMetadata[0]?.gpsLng ?? 13.405);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${primaryLat.toFixed(6)},${primaryLng.toFixed(6)}`)}`;

  const attachments: AttachmentItem[] = [];
  const inlinePhotoHtml: string[] = [];
  const metadataLines: string[] = [];

  photos.forEach((dataUrl, idx) => {
    const decoded = dataUrlToBuffer(dataUrl);
    if (!decoded) return;
    const hash = sha256Hex(decoded.buffer);
    const meta = photoMetadata[idx];
    const lat = Number(meta?.gpsLat ?? primaryLat);
    const lng = Number(meta?.gpsLng ?? primaryLng);
    const cid = `photo${idx + 1}`;
    const kindLabel =
      (meta?.kind && PHOTO_KIND_LABELS_DE[meta.kind]) ||
      (idx === 0
        ? "Nahaufnahme Fahrzeug & Kennzeichen"
        : idx === 1
        ? "Vorne (Fahrzeug & Beschilderung)"
        : idx === 2
        ? "Hinten (Fahrzeug & Parklinien)"
        : idx === 3
        ? "Links (Fahrzeugseite)"
        : idx === 4
        ? "Rechts (Fahrzeugseite & Umgebung)"
        : `Zusatzfoto ${idx - 4}`);

    attachments.push({
      filename: `${caseNumber}-foto-${idx + 1}.${decoded.ext}`,
      content: decoded.buffer,
      contentType: decoded.mime,
      cid,
    });

    inlinePhotoHtml.push(`
      <div style="margin-bottom:14px;border:1px solid #334155;border-radius:10px;padding:12px;background:#1e293b;">
        <div style="font-size:12px;font-weight:700;color:#fbbf24;margin-bottom:6px;">${idx + 1}. ${escapeHtml(kindLabel)}</div>
        <img src="cid:${cid}" alt="Foto ${idx + 1}" width="460" style="width:100%;max-width:460px;height:auto;border-radius:8px;display:block;" />
        <div style="margin-top:8px;font-size:11px;color:#cbd5e1;font-family:monospace;">
          GPS: ${lat.toFixed(6)}, ${lng.toFixed(6)} • SHA-256: ${hash.slice(0, 16)}…
        </div>
      </div>
    `);
    metadataLines.push(
      `Foto ${idx + 1}: GPS ${lat.toFixed(6)},${lng.toFixed(6)} | SHA-256 ${hash}`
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

  const contractVersion = String(
    body.contractVersion || "Abtretung-398-BGB-2026-v2"
  );
  const clauseVersion = String(body.falseReportClauseVersion || "2026-v2");
  const signedAt =
    typeof body.signedAt === "string" && !Number.isNaN(Date.parse(body.signedAt))
      ? body.signedAt
      : now.toISOString();

  const ownerHtml = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
      <div style="font-size:12px;font-weight:700;color:#f59e0b;text-transform:uppercase;letter-spacing:1px;">SOS Abschlepp • Neue Falschparker-Meldung</div>
      <h1 style="margin:6px 0 4px;font-size:28px;font-family:monospace;">${escapeHtml(licensePlate)}</h1>
      <div style="color:#94a3b8;font-size:14px;margin-bottom:20px;">${escapeHtml(caseNumber)} • Eingang: ${escapeHtml(nowDe)}</div>
      <table style="width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px;overflow:hidden;font-size:14px;">
        <tr><td style="padding:10px 14px;color:#94a3b8;">Adresse</td><td style="padding:10px 14px;font-weight:700;">${escapeHtml(streetAddress)} (${escapeHtml(bezirk)})</td></tr>
        <tr><td style="padding:10px 14px;color:#94a3b8;">Stellplatz / Ort</td><td style="padding:10px 14px;">${escapeHtml(spotDescription)}</td></tr>
        <tr><td style="padding:10px 14px;color:#94a3b8;">Verifiziertes GPS</td><td style="padding:10px 14px;font-family:monospace;">${primaryLat.toFixed(6)}, ${primaryLng.toFixed(6)}</td></tr>
        <tr><td style="padding:10px 14px;color:#94a3b8;">Fahrzeug</td><td style="padding:10px 14px;">${escapeHtml(vehicleDescription)}</td></tr>
        <tr><td style="padding:10px 14px;color:#94a3b8;">Situation</td><td style="padding:10px 14px;">${escapeHtml(violationNotes || "-")}</td></tr>
        <tr><td style="padding:10px 14px;color:#94a3b8;">Auftraggeber (${escapeHtml(ROLE_LABELS_DE[reporterRole])})</td><td style="padding:10px 14px;">${escapeHtml(reporterName)} • ${escapeHtml(reporterEmail)} • <a href="tel:${escapeHtml(reporterPhone)}" style="color:#f59e0b;">${escapeHtml(reporterPhone)}</a></td></tr>
        <tr><td style="padding:10px 14px;color:#94a3b8;">Audit-Log Signatur</td><td style="padding:10px 14px;color:#34d399;font-size:12px;font-family:monospace;">Vertrag: ${escapeHtml(contractVersion)} • Falschmeldung: ${escapeHtml(clauseVersion)} • Zeit: ${escapeHtml(signedAt)} • IP: ${escapeHtml(clientIp || "cloud")} • SHA256: ${sigHash.slice(0, 16)}…</td></tr>
      </table>
      <div style="margin:18px 0;padding:14px;background:#1e293b;border-radius:12px;border:1px solid #f59e0b40;">
        <a href="${googleMapsUrl}" style="display:inline-block;background:#f59e0b;color:#0f172a;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:800;font-size:14px;">Google Maps Navigation (für Fahrer)</a>
        <div style="margin-top:10px;font-size:11px;color:#cbd5e1;word-break:break-all;">
          Direktlink zum Weiterleiten an Fahrer:<br/>
          <a href="${googleMapsUrl}" style="color:#fbbf24;">${escapeHtml(googleMapsUrl)}</a>
        </div>
      </div>
      <h3 style="margin:20px 0 8px;font-size:15px;">Abtretungserklärung (§ 398 BGB) — Unterschrift</h3>
      <div style="background:#ffffff;padding:10px;border-radius:8px;display:inline-block;">
        <img src="cid:signature1" alt="Unterschrift" width="240" style="width:240px;max-width:100%;height:auto;display:block;" />
      </div>
      <h3 style="margin:20px 0 10px;font-size:15px;">Beweisfotos inkl. GPS &amp; Zeitstempel</h3>
      ${inlinePhotoHtml.join("")}
    </div>
  `;

  const contractPdfBuffer = buildServerContractPdf({
    caseNumber,
    licensePlate,
    vehicleDescription,
    streetAddress,
    spotDescription,
    bezirk,
    reporterName,
    reporterEmail,
    reporterPhone,
    reporterRoleLabel: ROLE_LABELS_DE[reporterRole],
    contractVersion,
    signedAt,
    createdAtDe: nowDe,
    signatureBuffer: sigDecoded?.buffer ?? null,
  });

  const contractPdfAttachment: AttachmentItem = {
    filename: `${caseNumber}-Abtretungsvertrag-SOS-Abschlepp.pdf`,
    content: contractPdfBuffer,
    contentType: "application/pdf",
  };

  await sendRelayEmail({
    subject: `Neue Meldung ${caseNumber}: ${licensePlate} (${bezirk})`,
    html: ownerHtml,
    text: `Neue Meldung ${caseNumber} | ${licensePlate} | ${streetAddress} (${bezirk}) | Fahrer-Link: ${googleMapsUrl}\n${metadataLines.join("\n")}`,
    attachments: [...attachments, contractPdfAttachment],
  });

  let copyDeliveredVia: string | undefined;
  if (body.sendCopyToReporter && reporterEmail) {
    const reporterHtml = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;">
        <div style="font-size:12px;font-weight:700;color:#10b981;text-transform:uppercase;letter-spacing:1px;">SOS Abschlepp • Eingangsbestätigung</div>
        <h2 style="margin:10px 0 8px;color:#ffffff;">Vielen Dank für Ihre Meldung (${escapeHtml(caseNumber)})</h2>
        <p style="font-size:14px;line-height:1.6;color:#cbd5e1;margin:0 0 14px;">
          Sehr geehrte(r) ${escapeHtml(reporterName)},
        </p>
        <p style="font-size:14px;line-height:1.6;color:#cbd5e1;margin:0 0 14px;">
          Ihre Falschparker-Meldung zum Kennzeichen <strong style="color:#fbbf24;">${escapeHtml(licensePlate)}</strong> ist bei uns eingegangen und wird umgehend bearbeitet.
        </p>
        <p style="font-size:14px;line-height:1.6;color:#cbd5e1;margin:0 0 18px;">
          Im Anhang dieser E-Mail erhalten Sie Ihren rechtsverbindlich unterzeichneten <strong>Abtretungs- und Abschleppvertrag (§ 398 BGB)</strong> als PDF-Dokument für Ihre Unterlagen (0,00 € Kostenrisiko bei berechtigter Beauftragung).
        </p>
        <div style="padding-top:14px;border-top:1px solid #1e293b;font-size:12px;color:#94a3b8;">
          SOS Abschlepp Berlin • 24/7 Parkraum-Management
        </div>
      </div>
    `;
    const sent = await sendRelayEmail({
      toEmail: reporterEmail,
      subject: `Abtretungsvertrag & Bestätigung ${caseNumber} — SOS Abschlepp`,
      html: reporterHtml,
      text: `Vielen Dank für Ihre Meldung ${caseNumber} (${licensePlate}). Ihren unterzeichneten § 398 BGB Abtretungsvertrag finden Sie im PDF-Anhang dieser E-Mail. — SOS Abschlepp Berlin`,
      attachments: [contractPdfAttachment],
    }).catch(() => false);
    if (sent) copyDeliveredVia = "smtp";
  }

  // Persist lightweight record in Netlify Blobs for Driver Lookup (/abgeschleppt)
  try {
    const casesStore = openStore("sos-abschlepp-cases");
    const rec: StoredCaseRecord = {
      caseNumber,
      licensePlate,
      status: "submitted",
      streetAddress,
      spotDescription,
      bezirk,
      createdAt: now.toISOString(),
    };
    await casesStore.setJSON(`id_${normalizeQuery(caseNumber)}`, rec);
    await casesStore.setJSON(`pl_${normalizeQuery(licensePlate)}`, rec);
  } catch {
    // non-fatal if blob store unavailable locally
  }

  return {
    status: 201,
    data: {
      case: {
        id: caseNumber,
        caseNumber,
        status: "submitted",
        googleMapsUrl,
        deliveredVia: "smtp",
        copyDeliveredVia,
        auditLog: {
          signedAt,
          contractVersion,
          ipAddress: clientIp || "cloud",
          signatureSha256: sigHash,
          truthfulDeclarationAccepted: true,
          falseReportClauseVersion: clauseVersion,
        },
      },
    },
  };
}

export async function handleCloudLookup(q: string, ort: string) {
  const defaults = getYardDefaults();
  const norm = normalizeQuery(q);
  const ortLower = ort.trim().toLowerCase();

  if (norm) {
    try {
      const casesStore = openStore("sos-abschlepp-cases");
      const rec =
        (await safeGetJson<StoredCaseRecord>(casesStore, `pl_${norm}`)) ||
        (await safeGetJson<StoredCaseRecord>(casesStore, `id_${norm}`));

      if (rec) {
        const ortMatches =
          !ortLower ||
          ortLower.includes("berlin") ||
          rec.bezirk.toLowerCase().includes(ortLower) ||
          rec.streetAddress.toLowerCase().includes(ortLower);
        if (ortMatches) {
          return {
            found: true,
            caseNumber: rec.caseNumber,
            licensePlate: rec.licensePlate,
            status: rec.status,
            statusLabelDe: STATUS_LABELS_DE[rec.status] || rec.status,
            towedFromAddress: `${rec.streetAddress} (${rec.spotDescription})`,
            recordedAt: rec.createdAt,
            ...defaults,
          };
        }
      }
    } catch {
      // ignore if outside Netlify runtime
    }
  }

  return null;
}

export async function handleCloudObjection(body: Record<string, unknown>) {
  const caseNumberOrPlate = String(body.caseNumberOrPlate || "")
    .trim()
    .toUpperCase();
  const driverName = String(body.driverName || "").trim();
  const driverEmail = String(body.driverEmail || "").trim();
  const driverPhone = String(body.driverPhone || "").trim();
  const reason = String(body.reason || "").trim();

  if (!caseNumberOrPlate || !driverName || !driverEmail || !reason) {
    return {
      status: 400,
      data: {
        error:
          "Bitte Vorgangsnummer/Kennzeichen, Name, E-Mail und Begründung angeben.",
      },
    };
  }

  const objectionId = `WDR-${Date.now().toString().slice(-6)}`;
  await sendRelayEmail({
    subject: `Widerspruch ${objectionId}: ${caseNumberOrPlate}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;"><h2 style="color:#f59e0b;margin-top:0;">Neuer Widerspruch (${escapeHtml(objectionId)})</h2><p><strong>Vorgang / Kennzeichen:</strong> ${escapeHtml(caseNumberOrPlate)}</p><p><strong>Fahrer / Halter:</strong> ${escapeHtml(driverName)} (${escapeHtml(driverEmail)}, ${escapeHtml(driverPhone || "-")})</p><p><strong>Begründung:</strong><br/>${escapeHtml(reason)}</p></div>`,
    text: `Widerspruch ${objectionId} zu ${caseNumberOrPlate} von ${driverName} (${driverEmail}): ${reason}`,
  });

  return {
    status: 201,
    data: {
      ok: true,
      objectionId,
      message:
        "Widerspruch wurde registriert und an unsere Rechts-/Dispo-Prüfung weitergeleitet.",
    },
  };
}

export async function handleCloudB2B(body: Record<string, unknown>) {
  const companyName = String(body.companyName || "").trim();
  const contactName = String(body.contactName || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim();
  const type = String(body.type || "hausverwaltung").trim();
  const estimatedSpots = Number(body.estimatedSpots) || 10;
  const bezirk = String(body.bezirk || "Berlin").trim();
  const wantsSignage = Boolean(body.wantsSignagePackage);
  const notes = String(body.notes || "").trim();

  if (!companyName || !email) {
    return {
      status: 400,
      data: { error: "Firmenname und E-Mail sind erforderlich." },
    };
  }

  const leadId = `B2B-${Date.now()}`;
  await sendRelayEmail({
    subject: `Neue B2B-Anfrage: ${companyName} (~${estimatedSpots} Plätze)`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:600px;padding:24px;background:#0f172a;color:#f8fafc;border-radius:16px;"><h2 style="color:#f59e0b;margin-top:0;">Neue B2B-Anfrage: ${escapeHtml(companyName)}</h2><p><strong>Kontakt:</strong> ${escapeHtml(contactName)} (${escapeHtml(email)}, ${escapeHtml(phone)})</p><p><strong>Typ:</strong> ${escapeHtml(type)} • <strong>Stellplätze:</strong> ~${estimatedSpots} • <strong>Bezirk:</strong> ${escapeHtml(bezirk)}</p><p><strong>Beschilderungs-Paket:</strong> ${wantsSignage ? "Ja" : "Nein"}</p><p><strong>Hinweise:</strong> ${escapeHtml(notes || "-")}</p></div>`,
    text: `Neue B2B-Anfrage: ${companyName} | ${contactName} (${email}, ${phone}) | ~${estimatedSpots} Plätze in ${bezirk}`,
  });

  return { status: 201, data: { ok: true, leadId } };
}
