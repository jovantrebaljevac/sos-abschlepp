export function getCentralApiUrl(): string | null {
  if (process.env.CENTRAL_API_URL) {
    return process.env.CENTRAL_API_URL;
  }
  // Only fall back to localhost Express API during local MacBook development
  if (process.env.NODE_ENV === "development" && !process.env.NETLIFY) {
    return "http://localhost:4000";
  }
  return null;
}

export function getPublicServiceKey(): string {
  return (
    process.env.PUBLIC_SERVICE_KEY || "sos-abschlepp-public-web-key-change-me"
  );
}

export async function callCentralPublicApi(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const baseUrl = getCentralApiUrl();
  if (!baseUrl) {
    throw new Error("CENTRAL_API_UNCONFIGURED");
  }
  const url = `${baseUrl}${path}`;
  const headers = new Headers(init?.headers);
  headers.set("x-public-key", getPublicServiceKey());
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(url, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(3000),
  });
}
