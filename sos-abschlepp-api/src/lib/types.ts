export type ReporterRole = "eigentuemer" | "mieter" | "hausverwaltung";
export type EvidencePhotoKind =
  | "plate_closeup"
  | "wide_front"
  | "wide_back"
  | "wide_left"
  | "wide_right"
  | "wide_context"
  | "damage_optional";

export interface PhotoMetadataItem {
  kind?: EvidencePhotoKind;
  capturedAt: string;
  gpsLat: number;
  gpsLng: number;
  gpsAccuracyM?: number;
  source?: string;
}

export interface EvidencePhoto {
  id: string;
  kind: EvidencePhotoKind;
  capturedAt: string;
  gpsLat: number;
  gpsLng: number;
  gpsAccuracyM?: number;
  source: string;
  sha256Hash: string;
}

export interface SignatureAuditLog {
  signedAt: string;
  contractVersion: string;
  ipAddress: string;
  signatureSha256: string;
  truthfulDeclarationAccepted: boolean;
  falseReportClauseVersion: string;
}

export interface TowingDispatch {
  dispatchId: string;
  caseNumber: string;
  partnerName: string;
  licensePlate: string;
  pickupAddress: string;
  spotDescription: string;
  bezirk: string;
  gpsLat: number;
  gpsLng: number;
  status: "queued" | "dispatched";
  dispatchedAt: string;
}

export interface HalterauskunftStub {
  requestId: string;
  caseNumber: string;
  licensePlate: string;
  legalBasis: string;
  module: string;
  status: "prepared_stub";
  preparedAt: string;
}

export interface CaseReport {
  id: string;
  caseNumber: string;
  streetAddress: string;
  spotDescription: string;
  bezirk: string;
  reporterRole: ReporterRole;
  reporterName: string;
  reporterPhone: string;
  reporterEmail: string;
  licensePlate: string;
  vehicleDescription: string;
  violationNotes: string;
  photos: EvidencePhoto[];
  auditLog: SignatureAuditLog;
  dispatch: TowingDispatch;
  halterauskunft: HalterauskunftStub;
  status: "submitted" | "dispatched" | "in_storage" | "released";
  createdAt: string;
}

export interface CaseReportPayload {
  locationTitle?: string;
  streetAddress: string;
  spotDescription?: string;
  bezirk: string;
  reporterRole?: ReporterRole;
  reporterName: string;
  reporterPhone: string;
  reporterEmail?: string;
  sendCopyToReporter?: boolean;
  licensePlate: string;
  vehicleDescription: string;
  violationNotes?: string;
  assignmentSignatureDataUrl: string;
  signedAt?: string;
  contractVersion?: string;
  photos: string[];
  photoMetadata: PhotoMetadataItem[];
  gpsLat: number;
  gpsLng: number;
  gpsAccuracyM?: number;
  truthfulDeclarationAccepted: boolean;
  falseReportClauseVersion?: string;
}

export interface ObjectionPayload {
  caseNumberOrPlate: string;
  driverName: string;
  driverEmail: string;
  driverPhone?: string;
  reason: string;
}

export interface B2BLeadPayload {
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  type: string;
  estimatedSpots: number;
  bezirk: string;
  wantsSignagePackage: boolean;
  notes?: string;
}
