import { NextResponse } from "next/server";
import { callCentralPublicApi } from "@/lib/ops-bridge";
import { handleCloudB2B, isCloudRelayReady } from "@/lib/cloud-relay";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orgId = searchParams.get("orgId");
    const suffix = orgId ? `?orgId=${encodeURIComponent(orgId)}` : "";
    const res = await callCentralPublicApi(`/public/b2b${suffix}`);
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Zentraler API-Server nicht erreichbar." },
      { status: 503 }
    );
  }
}

export async function POST(req: Request) {
  let rawBody = "";
  try {
    rawBody = await req.text();
    const res = await callCentralPublicApi("/public/b2b", {
      method: "POST",
      body: rawBody,
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    if (!process.env.CENTRAL_API_URL && isCloudRelayReady()) {
      try {
        const body = JSON.parse(rawBody || "{}") as Record<string, unknown>;
        const res = await handleCloudB2B(body);
        return NextResponse.json(res.data, { status: res.status });
      } catch (err) {
        console.error("Cloud B2B error:", err);
        return NextResponse.json(
          { error: "Fehler beim Senden der B2B-Anfrage." },
          { status: 500 }
        );
      }
    }

    if (!process.env.CENTRAL_API_URL) {
      return NextResponse.json(
        {
          ok: true,
          leadId: `B2B-PREVIEW-${Date.now().toString().slice(-4)}`,
          mode: "netlify-preview",
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      { error: "Zentraler API-Server nicht erreichbar." },
      { status: 503 }
    );
  }
}
