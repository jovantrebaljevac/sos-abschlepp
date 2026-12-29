import { NextResponse } from "next/server";
import { callCentralPublicApi } from "@/lib/ops-bridge";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: "register" | "login" | "forgot" | "reset" | "delete";
      [key: string]: unknown;
    };

    const routeMap: Record<string, string> = {
      register: "/public/register",
      login: "/public/login",
      forgot: "/public/forgot-password",
      reset: "/public/reset-password",
      delete: "/public/delete-account",
    };

    const path = routeMap[body.action || "register"] || "/public/register";

    const res = await callCentralPublicApi(path, {
      method: "POST",
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Verbindung zum Server fehlgeschlagen." },
      { status: 503 }
    );
  }
}
