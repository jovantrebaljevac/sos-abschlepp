import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { ReporterRole } from "./types.js";

export interface StoredAccount {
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

export interface PublicAccountProfile {
  accountId: string;
  email: string;
  reporterName: string;
  reporterPhone: string;
  reporterRole: ReporterRole;
  streetAddress: string;
  spotDescription: string;
  bezirk: string;
  createdAt: string;
}

interface ResetEntry {
  code: string;
  expiresAtMs: number;
}

const STORE_PATH = path.join(process.cwd(), ".accounts.json");
const accountMap = new Map<string, StoredAccount>();
const resetCodes = new Map<string, ResetEntry>();

function loadAccountsFromDisk() {
  try {
    if (!fs.existsSync(STORE_PATH)) return;
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as StoredAccount[];
    if (Array.isArray(parsed)) {
      for (const acc of parsed) {
        if (acc?.email) {
          accountMap.set(acc.email.toLowerCase(), acc);
        }
      }
    }
  } catch {
    // ignore corrupted local store
  }
}

function saveAccountsToDisk() {
  try {
    fs.writeFileSync(
      STORE_PATH,
      JSON.stringify(Array.from(accountMap.values()), null, 2),
      "utf8"
    );
  } catch {
    // ignore disk errors
  }
}

loadAccountsFromDisk();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function toPublicProfile(acc: StoredAccount): PublicAccountProfile {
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

export function registerAccount(input: {
  email: string;
  password: string;
  reporterName: string;
  reporterPhone: string;
  reporterRole: ReporterRole;
  streetAddress: string;
  spotDescription: string;
  bezirk: string;
}): { ok: true; account: PublicAccountProfile } | { ok: false; error: string; status: number } {
  const emailNorm = input.email.trim().toLowerCase();
  if (!emailNorm || !emailNorm.includes("@")) {
    return { ok: false, error: "Bitte eine gültige E-Mail-Adresse eingeben.", status: 400 };
  }
  if (input.password.length < 6) {
    return { ok: false, error: "Passwort muss mindestens 6 Zeichen lang sein.", status: 400 };
  }
  if (accountMap.has(emailNorm)) {
    return {
      ok: false,
      error: "Für diese E-Mail existiert bereits ein Konto. Bitte anmelden.",
      status: 409,
    };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const accountId = `KND-${Date.now().toString().slice(-6)}`;
  const stored: StoredAccount = {
    accountId,
    email: emailNorm,
    passwordSalt: salt,
    passwordHash: hashPassword(input.password, salt),
    reporterName: input.reporterName.trim(),
    reporterPhone: input.reporterPhone.trim(),
    reporterRole: input.reporterRole,
    streetAddress: input.streetAddress.trim(),
    spotDescription: input.spotDescription.trim(),
    bezirk: input.bezirk.trim() || "Mitte",
    createdAt: new Date().toISOString(),
  };

  accountMap.set(emailNorm, stored);
  saveAccountsToDisk();
  return { ok: true, account: toPublicProfile(stored) };
}

export function authenticateAccount(
  email: string,
  password: string
): { ok: true; account: PublicAccountProfile } | { ok: false; error: string } {
  const emailNorm = email.trim().toLowerCase();
  const stored = accountMap.get(emailNorm);
  if (!stored) {
    return { ok: false, error: "E-Mail oder Passwort ungültig." };
  }

  const candidate = hashPassword(password, stored.passwordSalt);
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(stored.passwordHash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: "E-Mail oder Passwort ungültig." };
  }

  return { ok: true, account: toPublicProfile(stored) };
}

export function deleteAccount(
  email: string,
  accountId: string
): { ok: true; deletedAccountId: string } | { ok: false; error: string; status: number } {
  const emailNorm = email.trim().toLowerCase();
  const stored = accountMap.get(emailNorm);
  if (!stored || stored.accountId !== accountId.trim()) {
    return { ok: false, error: "Konto nicht gefunden.", status: 404 };
  }

  accountMap.delete(emailNorm);
  resetCodes.delete(emailNorm);
  saveAccountsToDisk();
  return { ok: true, deletedAccountId: stored.accountId };
}

export function createPasswordResetCode(
  email: string
): { ok: true; code: string; account: PublicAccountProfile } | { ok: false; error: string } {
  const emailNorm = email.trim().toLowerCase();
  const stored = accountMap.get(emailNorm);
  if (!stored) {
    return { ok: false, error: "Kein Konto zu dieser E-Mail gefunden." };
  }
  const code = String(crypto.randomInt(100000, 999999));
  resetCodes.set(emailNorm, {
    code,
    expiresAtMs: Date.now() + 15 * 60 * 1000,
  });
  return { ok: true, code, account: toPublicProfile(stored) };
}

export function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string
): { ok: true; account: PublicAccountProfile } | { ok: false; error: string; status: number } {
  const emailNorm = email.trim().toLowerCase();
  const stored = accountMap.get(emailNorm);
  const entry = resetCodes.get(emailNorm);

  if (!stored || !entry) {
    return { ok: false, error: "Reset-Code ungültig oder abgelaufen.", status: 400 };
  }
  if (Date.now() > entry.expiresAtMs || entry.code !== code.trim()) {
    return { ok: false, error: "Reset-Code ungültig oder abgelaufen.", status: 400 };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: "Neues Passwort muss mindestens 6 Zeichen lang sein.", status: 400 };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  stored.passwordSalt = salt;
  stored.passwordHash = hashPassword(newPassword, salt);
  accountMap.set(emailNorm, stored);
  resetCodes.delete(emailNorm);
  saveAccountsToDisk();
  return { ok: true, account: toPublicProfile(stored) };
}
