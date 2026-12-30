import { NextResponse } from "next/server";
import { BERLIN_BEZIRKE } from "@/lib/i18n";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: "Ungültige GPS-Koordinaten." },
      { status: 400 }
    );
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat.toFixed(6)
    )}&lon=${encodeURIComponent(lng.toFixed(6))}&accept-language=de&addressdetails=1`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "SoSAbschleppBerlin/1.0 (https://sos-abschlepp.netlify.app)",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Adressauflösung derzeit nicht verfügbar." },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        road?: string;
        pedestrian?: string;
        house_number?: string;
        postcode?: string;
        city?: string;
        town?: string;
        village?: string;
        borough?: string;
        suburb?: string;
        city_district?: string;
      };
    };

    const addr = data.address ?? {};
    const street = [addr.road || addr.pedestrian || "", addr.house_number || ""]
      .filter(Boolean)
      .join(" ")
      .trim();
    const cityPart = [
      addr.postcode || "",
      addr.city || addr.town || addr.village || "Berlin",
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    const formattedAddress =
      [street, cityPart].filter(Boolean).join(", ") ||
      data.display_name ||
      "Berlin";

    const candidateFields = [
      addr.borough,
      addr.city_district,
      addr.suburb,
      data.display_name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchedBezirk =
      BERLIN_BEZIRKE.find((b) =>
        candidateFields.includes(b.toLowerCase())
      ) ||
      BERLIN_BEZIRKE.find((b) =>
        b
          .toLowerCase()
          .split("-")
          .some((part) => part.length > 3 && candidateFields.includes(part))
      ) ||
      "Mitte";

    return NextResponse.json({
      address: formattedAddress,
      bezirk: matchedBezirk,
    });
  } catch {
    return NextResponse.json(
      { error: "Adresse konnte nicht automatisch ermittelt werden." },
      { status: 502 }
    );
  }
}
