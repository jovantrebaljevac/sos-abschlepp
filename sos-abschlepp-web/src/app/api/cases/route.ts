import { NextResponse } from "next/server";
import { callCentralPublicApi } from "@/lib/ops-bridge";

export async function GET() {
  return NextResponse.json({
    locations: [],
  });
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const clientIp =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      req.headers.get("cf-connecting-ip") ||
      "";

    const res = await callCentralPublicApi("/public/cases", {
      method: "POST",
      headers: clientIp ? { "x-forwarded-for": clientIp } : undefined,
      body: rawBody,
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    // Allow standalone preview testing on Netlify when CENTRAL_API_URL is not configured yet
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
