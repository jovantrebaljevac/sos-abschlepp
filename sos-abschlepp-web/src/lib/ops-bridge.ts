export function getCentralApiUrl(): string {
  return process.env.CENTRAL_API_URL || "http://localhost:4000";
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
  const url = `${getCentralApiUrl()}${path}`;
  const headers = new Headers(init?.headers);
  headers.set("x-public-key", getPublicServiceKey());
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });
}
