import type {
  CaseReport,
  HalterauskunftRequest,
  HalterauskunftResult,
  TowingDispatch,
} from "./types";

/**
 * Prepares a structured dispatch payload for our Berlin towing partner / fleet.
 */
export function buildTowingDispatchPayload(report: CaseReport): TowingDispatch {
  const leadPhoto = report.photos[0];
  return {
    dispatchId: `DSP-${report.caseNumber}`,
    caseNumber: report.caseNumber,
    partnerName: "SoS Abschlepp Flotte Berlin (Eigenbetrieb)",
    licensePlate: report.licensePlate,
    pickupAddress: report.streetAddress,
    spotDescription: report.spotDescription,
    bezirk: report.bezirk,
    gpsLat: leadPhoto?.gpsLat ?? 52.52,
    gpsLng: leadPhoto?.gpsLng ?? 13.405,
    status: "queued",
    dispatchedAt: new Date().toISOString(),
  };
}

/**
 * Client/service stub preparing a KBA / Zulassungsstelle owner lookup (Halterauskunft)
 * via partner law firm or RDG-licensed collection agency.
 */
export function prepareHalterauskunftStub(
  report: Pick<CaseReport, "caseNumber" | "licensePlate" | "streetAddress" | "createdAt">
): { request: HalterauskunftRequest; result: HalterauskunftResult } {
  const request: HalterauskunftRequest = {
    caseNumber: report.caseNumber,
    licensePlate: report.licensePlate,
    incidentAt: report.createdAt,
    locationAddress: report.streetAddress,
    legalBasis: "§ 858 BGB / § 39 StVG",
    requestedByPartner: "Partnerkanzlei / RDG-Inkasso",
  };

  const result: HalterauskunftResult = {
    requestId: `KBA-${report.caseNumber}`,
    status: "prepared_stub",
    estimatedCostEur: 18.5,
    legalPartnerModule: "RDG-Inkasso / Partnerkanzlei Berlin (Ready for API hook)",
    preparedAt: new Date().toISOString(),
  };

  return { request, result };
}
