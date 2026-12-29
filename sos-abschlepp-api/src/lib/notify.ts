import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";

export interface AttachmentItem {
  filename: string;
  content: Buffer;
  contentType: string;
  cid?: string;
}

export interface RelayConfig {
  ownerEmail: string;
  ownerPhone: string;
  yardName: string;
  yardAddress: string;
  yardPhone: string;
  yardHours: string;
}

export function getRelayConfig(): RelayConfig {
  return {
    ownerEmail: process.env.OWNER_EMAIL || "jovantrebaljevac@gmail.com",
    ownerPhone: process.env.OWNER_PHONE || "+381641211193",
    yardName:
      process.env.YARD_NAME || "SoS Abschlepp Verwahrhof Berlin-Lichtenberg",
    yardAddress:
      process.env.YARD_ADDRESS || "Herzbergstraße 84, 10365 Berlin",
    yardPhone: process.env.YARD_PHONE || "+381641211193",
    yardHours:
      process.env.YARD_HOURS || "Mo–So 00:00–24:00 (24/7 nach Anruf)",
  };
}

export function dataUrlToBuffer(dataUrl: string): {
  buffer: Buffer;
  mime: string;
  ext: string;
} | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const buffer = Buffer.from(match[2], "base64");
  const ext = mime.includes("png")
    ? "png"
    : mime.includes("svg")
    ? "svg"
    : "jpg";
  return { buffer, mime, ext };
}

export async function sendOwnerEmail(options: {
  subject: string;
  html: string;
  text: string;
  attachments?: AttachmentItem[];
  previewName: string;
  toEmail?: string;
}): Promise<{ deliveredVia: "smtp" | "resend" | "local-outbox"; previewPath?: string }> {
  const cfg = getRelayConfig();
  const recipient = options.toEmail || cfg.ownerEmail;

  // 1. German SMTP (Hetzner / IONOS / Netcup / Postfix)
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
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
        contentDisposition: a.cid ? ("inline" as const) : ("attachment" as const),
      })),
    });
    console.log(`[SMTP EMAIL SENT -> ${recipient}] ${options.subject}`);
    return { deliveredVia: "smtp" };
  }

  // 2. Resend EU API
  if (process.env.RESEND_API_KEY) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "dispo@sos-abschlepp.de",
        to: [recipient],
        subject: options.subject,
        text: options.text,
        html: options.html,
        attachments: options.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content.toString("base64"),
        })),
      }),
    });
    return { deliveredVia: "resend" };
  }

  // 3. Local MacBook Outbox preview (.html file you can open in Safari!)
  const outboxDir = path.join(process.cwd(), ".outbox");
  if (!fs.existsSync(outboxDir)) {
    fs.mkdirSync(outboxDir, { recursive: true });
  }
  const previewPath = path.join(outboxDir, `${options.previewName}.html`);
  fs.writeFileSync(previewPath, options.html, "utf8");
  console.log(
    `[LOCAL EMAIL PREVIEW -> ${recipient}] ${options.subject}\n  Saved preview: ${previewPath}`
  );
  return { deliveredVia: "local-outbox", previewPath };
}

export async function sendOwnerSms(shortText: string): Promise<void> {
  const cfg = getRelayConfig();
  if (process.env.SEVEN_IO_API_KEY && cfg.ownerPhone) {
    await fetch("https://gateway.seven.io/api/sms", {
      method: "POST",
      headers: {
        "X-Api-Key": process.env.SEVEN_IO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: cfg.ownerPhone,
        text: shortText,
        from: "SoSAbschlep",
      }),
    }).catch(() => {});
    return;
  }
  console.log(`[SMS PREVIEW -> ${cfg.ownerPhone}] ${shortText}`);
}
