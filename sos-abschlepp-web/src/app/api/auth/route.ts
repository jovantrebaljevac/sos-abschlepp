import { NextResponse } from "next/server";
import { callCentralPublicApi } from "@/lib/ops-bridge";
import { handleCloudAuth, isCloudRelayReady } from "@/lib/cloud-relay";

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  try {
    const routeMap: Record<string, string> = {
      register: "/public/register",
      login: "/public/login",
      forgot: "/public/forgot-password",
      reset: "/public/reset-password",
      delete: "/public/delete-account",
    };

    const action = String(body.action || "register");
    const path = routeMap[action] || "/public/register";

    const res = await callCentralPublicApi(path, {
      method: "POST",
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    if (!process.env.CENTRAL_API_URL && isCloudRelayReady()) {
      try {
        const res = await handleCloudAuth(body);
        return NextResponse.json(res.data, { status: res.status });
      } catch (err) {
        console.error("Cloud auth error:", err);
        return NextResponse.json(
          { error: "Cloud-Authentifizierung fehlgeschlagen." },
          { status: 500 }
        );
      }
    }
    return NextResponse.json(
      { error: "Verbindung zum Server fehlgeschlagen." },
      { status: 503 }
    );
  }
}
