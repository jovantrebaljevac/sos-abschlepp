import { NextResponse } from "next/server";
import { callCentralPublicApi } from "@/lib/ops-bridge";

const YARD_DEFAULTS = {
  yardName: "SoS Abschlepp Verwahrhof Berlin-Lichtenberg",
  yardAddress: "Herzbergstraße 84, 10365 Berlin",
  yardPhone: "+381641211193",
  yardHours: "Mo–So 00:00–24:00 (24/7 nach Anruf)",
  baseFeeEur: 265,
  dailyStorageEur: 22,
  paymentMethods: ["EC-/Girocard", "Kreditkarte", "Barzahlung", "Vorab-Überweisung"],
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const ort = (searchParams.get("ort") || "").trim();
  const qs = new URLSearchParams();
  if (q) qs.set("q", q);
  if (ort) qs.set("ort", ort);
  const path = qs.toString() ? `/public/info?${qs.toString()}` : "/public/info";

  try {
    const res = await callCentralPublicApi(path);
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({
        ...YARD_DEFAULTS,
        ...data,
        paymentMethods: data.paymentMethods ?? YARD_DEFAULTS.paymentMethods,
      });
    }
  } catch {
    // fallback below when standalone
  }

  // Standalone fallback demo match for BER-2026-DEMO / B-SOS 2026
  const norm = q.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const ortLower = ort.toLowerCase();
  const ortOk =
    !ortLower || ortLower.includes("berlin") || ortLower.includes("mitte");

  if (norm && ortOk && (norm === "BER2026DEMO" || norm === "BSOS2026")) {
    return NextResponse.json({
      found: true,
      caseNumber: "BER-2026-DEMO",
      licensePlate: "B-SOS 2026",
      status: "in_storage",
      statusLabelDe: "Auf Verwahrhof abgestellt (abholbereit)",
      towedFromAddress: "Friedrichstraße 120, 10117 Berlin (Privatstellplatz Nr. 4)",
      recordedAt: "2026-12-28T18:10:00.000Z",
      ...YARD_DEFAULTS,
    });
  }

  return NextResponse.json({
    found: false,
    ...YARD_DEFAULTS,
  });
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const res = await callCentralPublicApi("/public/objection", {
      method: "POST",
      body: rawBody,
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    if (!process.env.CENTRAL_API_URL) {
      const objectionId = `WDR-PREVIEW-${Date.now().toString().slice(-4)}`;
      return NextResponse.json(
        {
          ok: true,
          objectionId,
          message: "Vorschau-Modus (Netlify): Widerspruch lokal simuliert.",
        },
        { status: 201 }
      );
    }
    return NextResponse.json(
      { error: "Verbindung zum Server fehlgeschlagen." },
      { status: 503 }
    );
  }
}
