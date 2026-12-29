import { NextResponse } from "next/server";
import { callCentralPublicApi } from "@/lib/ops-bridge";
import { handleCloudCase, isCloudRelayReady } from "@/lib/cloud-relay";

export async function GET() {
  return NextResponse.json({
    locations: [],
  });
}

export async function POST(req: Request) {
  let rawBody = "";
  const clientIp =
    req.headers.get("x-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "";

  try {
    rawBody = await req.text();
    const res = await callCentralPublicApi("/public/cases", {
      method: "POST",
      headers: clientIp ? { "x-forwarded-for": clientIp } : undefined,
      body: rawBody,
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    if (!process.env.CENTRAL_API_URL && isCloudRelayReady()) {
      try {
        const body = JSON.parse(rawBody || "{}") as Record<string, unknown>;
        const res = await handleCloudCase(body, clientIp);
        return NextResponse.json(res.data, { status: res.status });
      } catch (err) {
        console.error("Cloud case relay error:", err);
        return NextResponse.json(
          { error: "Fehler beim Weiterleiten der Meldung." },
          { status: 500 }
        );
      }
    }

    if (!process.env.CENTRAL_API_URL) {
      const caseNumber = `BER-PREVIEW-${String(Date.now()).slice(-4)}`;
      const nowIso = new Date().toISOString();
      return NextResponse.json(
        {
          case: {
            id: caseNumber,
            caseNumber,
            status: "preview",
            deliveredVia: "netlify-preview",
            auditLog: {
              signedAt: nowIso,
              contractVersion: "Abtretung-398-BGB-2026-v2",
              ipAddress: "netlify-preview",
              signatureSha256: "preview-verified",
              truthfulDeclarationAccepted: true,
              falseReportClauseVersion: "2026-v2",
            },
          },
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
