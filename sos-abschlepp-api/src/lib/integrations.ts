import type {
  CaseReport,
  HalterauskunftStub,
  TowingDispatch,
} from "./types.js";

const recentCases = new Map<string, CaseReport>();

// Seed one demo entry so driver portal lookups can be tested immediately
const DEMO_CASE: CaseReport = {
  id: "BER-2026-DEMO",
  caseNumber: "BER-2026-DEMO",
  streetAddress: "Friedrichstraße 120, 10117 Berlin",
  spotDescription: "Privatstellplatz Nr. 4 (Innenhof)",
  bezirk: "Mitte",
  reporterRole: "eigentuemer",
  reporterName: "Verifizierter Auftraggeber",
  reporterPhone: "+49 30 000000",
  reporterEmail: "info@sos-abschlepp.de",
  licensePlate: "B-SOS 2026",
  vehicleDescription: "VW Golf, Schwarz",
  violationNotes: "Steht auf meinem Stellplatz",
  photos: [],
  auditLog: {
    signedAt: "2026-12-28T18:10:00.000Z",
    contractVersion: "Abtretung-398-BGB-2026-v2",
    ipAddress: "127.0.0.1",
    signatureSha256: "demo-verified",
    truthfulDeclarationAccepted: true,
    falseReportClauseVersion: "2026-v2",
  },
  dispatch: {
    dispatchId: "DSP-BER-2026-DEMO",
    caseNumber: "BER-2026-DEMO",
    partnerName: "SOS Abschlepp Flotte Berlin",
    licensePlate: "B-SOS 2026",
    pickupAddress: "Friedrichstraße 120, 10117 Berlin",
    spotDescription: "Privatstellplatz Nr. 4 (Innenhof)",
    bezirk: "Mitte",
    gpsLat: 52.526,
    gpsLng: 13.388,
    status: "dispatched",
    dispatchedAt: "2026-12-28T18:12:00.000Z",
  },
  halterauskunft: {
    requestId: "KBA-BER-2026-DEMO",
    caseNumber: "BER-2026-DEMO",
    licensePlate: "B-SOS 2026",
    legalBasis: "§ 858 BGB / § 39 StVG",
    module: "Partnerkanzlei / RDG-Inkasso (Berlin)",
    status: "prepared_stub",
    preparedAt: "2026-12-28T18:12:00.000Z",
  },
  status: "in_storage",
  createdAt: "2026-12-28T18:10:00.000Z",
};

recentCases.set(DEMO_CASE.caseNumber, DEMO_CASE);

function normalizeQuery(q: string): string {
  return q.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

export function recordSubmittedCase(report: CaseReport): void {
  recentCases.set(report.caseNumber, report);
}

export function findCaseByPlateOrId(query: string): CaseReport | null {
  const norm = normalizeQuery(query);
  if (!norm) return null;

  for (const item of recentCases.values()) {
    if (
      normalizeQuery(item.caseNumber) === norm ||
      normalizeQuery(item.licensePlate) === norm
    ) {
      return item;
    }
  }
  return null;
}

export async function forwardToTowingPartner(params: {
  caseNumber: string;
  licensePlate: string;
  pickupAddress: string;
  spotDescription: string;
  bezirk: string;
  gpsLat: number;
  gpsLng: number;
}): Promise<TowingDispatch> {
  const dispatch: TowingDispatch = {
    dispatchId: `DSP-${params.caseNumber}`,
    caseNumber: params.caseNumber,
    partnerName: process.env.TOW_PARTNER_NAME || "SOS Abschlepp Flotte Berlin",
    licensePlate: params.licensePlate,
    pickupAddress: params.pickupAddress,
    spotDescription: params.spotDescription,
    bezirk: params.bezirk,
    gpsLat: params.gpsLat,
    gpsLng: params.gpsLng,
    status: "queued",
    dispatchedAt: new Date().toISOString(),
  };

  if (process.env.TOW_PARTNER_WEBHOOK_URL) {
    await fetch(process.env.TOW_PARTNER_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dispatch),
    }).catch(() => {});
    dispatch.status = "dispatched";
  }

  return dispatch;
}

export function prepareHalterauskunft(params: {
  caseNumber: string;
  licensePlate: string;
}): HalterauskunftStub {
  return {
    requestId: `KBA-${params.caseNumber}`,
    caseNumber: params.caseNumber,
    licensePlate: params.licensePlate,
    legalBasis: "§ 858 BGB / § 39 StVG",
    module: process.env.INKASSO_PARTNER || "Partnerkanzlei / RDG-Inkasso (Stub)",
    status: "prepared_stub",
    preparedAt: new Date().toISOString(),
  };
}
