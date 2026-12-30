export type Lang = "de" | "en";

export type ReporterRole = "eigentuemer" | "mieter" | "hausverwaltung";

export type EvidencePhotoKind =
  | "plate_closeup"
  | "wide_front"
  | "wide_back"
  | "wide_left"
  | "wide_right"
  | "wide_context"
  | "damage_optional";

export type UserRole =
  | "melder"
  | "b2b_admin"
  | "dispatcher"
  | "driver"
  | "superadmin";

export type OrgType = "hausverwaltung" | "commercial" | "private";

export type CaseStatus =
  | "submitted"
  | "under_review"
  | "rejected"
  | "dispatched"
  | "on_site"
  | "empty_run"
  | "towed_to_yard"
  | "in_storage"
  | "released"
  | "collection";

export type MediaStage =
  | "report"
  | "pre_tow"
  | "loading"
  | "yard"
  | "empty_run";

export type PaymentMethod = "cash" | "ec_card" | "invoice" | "inkasso";

export interface EvidencePhoto {
  id: string;
  kind: EvidencePhotoKind;
  dataUrl: string;
  capturedAt: string;
  gpsLat: number;
  gpsLng: number;
  gpsAccuracyM?: number;
  source: string;
  sha256Hash?: string;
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
  status: "queued" | "dispatched" | "acknowledged";
  dispatchedAt: string;
}

export interface CaseReport {
  caseNumber: string;
  licensePlate: string;
  vehicleDescription: string;
  streetAddress: string;
  spotDescription: string;
  bezirk: string;
  reporterRole: ReporterRole;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  violationNotes: string;
  photos: EvidencePhoto[];
  assignmentSignatureDataUrl: string;
  auditLog: SignatureAuditLog;
  towingDispatch?: TowingDispatch;
  createdAt: string;
}

export interface HalterauskunftRequest {
  caseNumber: string;
  licensePlate: string;
  incidentAt: string;
  locationAddress: string;
  legalBasis: "§ 858 BGB / § 39 StVG";
  requestedByPartner: "Partnerkanzlei / RDG-Inkasso";
}

export interface HalterauskunftResult {
  requestId: string;
  status: "prepared_stub" | "pending_kba" | "completed";
  estimatedCostEur: number;
  legalPartnerModule: string;
  preparedAt: string;
}

export interface DriverLookupResult {
  found: boolean;
  caseNumber?: string;
  licensePlate?: string;
  status?: string;
  statusLabelDe?: string;
  towedFromAddress?: string;
  recordedAt?: string;
  yardName: string;
  yardAddress: string;
  yardPhone: string;
  yardHours: string;
  baseFeeEur: number;
  dailyStorageEur: number;
  paymentMethods: string[];
}

export interface Organization {
  id: string;
  name: string;
  type: OrgType;
  vatId: string;
  billingEmail: string;
  contactPerson: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
}

export interface ParkingLocation {
  id: string;
  orgId: string;
  title: string;
  streetAddress: string;
  postalCode: string;
  bezirk: string;
  lat: number;
  lng: number;
  spotCount: number;
  signageVerified: boolean;
  members: string[];
  createdAt: string;
}

export interface Truck {
  id: string;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  status: "available" | "busy" | "offline";
  currentBezirk: string;
}

export interface CaseMedia {
  id: string;
  caseId: string;
  stage: MediaStage;
  dataUrl: string;
  sha256Hash: string;
  gpsLat: number;
  gpsLng: number;
  capturedAt: string;
}

export interface YardRecord {
  caseId: string;
  yardName: string;
  yardAddress: string;
  arrivedAt: string;
  releasedAt: string | null;
  baseFeeEur: number;
  dailyStorageEur: number;
  totalPaidEur: number | null;
  paymentMethod: PaymentMethod | null;
  releaseNote?: string;
}

export interface TowingCase {
  id: string;
  caseNumber: string;
  locationId: string;
  locationTitle: string;
  streetAddress: string;
  bezirk: string;
  reporterName: string;
  reporterPhone: string;
  reporterEmail: string;
  licensePlate: string;
  vehicleDescription: string;
  violationNotes: string;
  status: CaseStatus;
  rejectionReason?: string;
  assignedTruckId: string | null;
  assignmentSignatureDataUrl: string;
  policeNotifiedAt: string | null;
  policeReference: string | null;
  media: CaseMedia[];
  yardRecord: YardRecord | null;
  createdAt: string;
  updatedAt: string;
}

export interface B2BLead {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  type: OrgType;
  estimatedSpots: number;
  bezirk: string;
  wantsSignagePackage: boolean;
  notes: string;
  createdAt: string;
}

export interface DatabaseState {
  organizations: Organization[];
  locations: ParkingLocation[];
  trucks: Truck[];
  cases: TowingCase[];
  leads: B2BLead[];
}
