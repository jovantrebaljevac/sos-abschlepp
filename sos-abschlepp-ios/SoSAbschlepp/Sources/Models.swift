import Foundation

enum AppLang: String, CaseIterable {
    case de
    case en
}

enum ReporterRole: String, CaseIterable, Codable {
    case eigentuemer
    case mieter
    case hausverwaltung

    func label(_ state: AppState) -> String {
        switch self {
        case .eigentuemer:
            return state.t("Eigentümer", "Owner")
        case .mieter:
            return state.t("Mieter", "Tenant")
        case .hausverwaltung:
            return state.t("Betreiber", "Operator")
        }
    }
}

enum EvidencePhotoKind: String, Codable {
    case plate_closeup
    case wide_front
    case wide_back
    case wide_left
    case wide_right
    case wide_context
    case damage_optional
}

struct PhotoMetadataPayload: Codable {
    let kind: EvidencePhotoKind
    let capturedAt: String
    let gpsLat: Double
    let gpsLng: Double
    let gpsAccuracyM: Double?
    let source: String
}

struct CreateCaseRequest: Codable {
    let streetAddress: String
    let spotDescription: String
    let bezirk: String
    let reporterRole: ReporterRole
    let reporterName: String
    let reporterEmail: String
    let reporterPhone: String
    let sendCopyToReporter: Bool
    let licensePlate: String
    let vehicleModel: String?
    let vehicleColor: String?
    let vehicleDescription: String
    let violationNotes: String
    let assignmentSignatureDataUrl: String
    let signedAt: String
    let contractVersion: String
    let photos: [String]
    let photoMetadata: [PhotoMetadataPayload]
    let gpsLat: Double
    let gpsLng: Double
    let gpsAccuracyM: Double?
    let truthfulDeclarationAccepted: Bool
    let falseReportClauseVersion: String
}

struct SignatureAuditLogResponse: Codable {
    let signedAt: String
    let contractVersion: String
    let ipAddress: String
    let signatureSha256: String
    let truthfulDeclarationAccepted: Bool
    let falseReportClauseVersion: String
}

struct CreatedCaseSummary: Codable {
    let id: String
    let caseNumber: String
    let status: String
    let auditLog: SignatureAuditLogResponse?
}

struct CreateCaseResponse: Codable {
    let caseItem: CreatedCaseSummary

    enum CodingKeys: String, CodingKey {
        case caseItem = "case"
    }
}

struct YardInfoResponse: Codable {
    let found: Bool?
    let caseNumber: String?
    let licensePlate: String?
    let status: String?
    let statusLabelDe: String?
    let towedFromAddress: String?
    let yardName: String
    let yardAddress: String
    let yardPhone: String
    let yardHours: String
    let baseFeeEur: Int?
    let dailyStorageEur: Int?
    let paymentMethods: [String]?
}

struct ObjectionRequest: Codable {
    let caseNumberOrPlate: String
    let driverName: String
    let driverEmail: String
    let driverPhone: String
    let reason: String
}

struct ObjectionResponse: Codable {
    let ok: Bool
    let objectionId: String
    let message: String
}

struct RegisterAccountRequest: Codable {
    let action: String
    let email: String
    let password: String
    let reporterName: String
    let reporterPhone: String
    let reporterRole: ReporterRole
    let streetAddress: String
    let spotDescription: String
    let bezirk: String
}

struct LoginAccountRequest: Codable {
    let action: String
    let email: String
    let password: String
}

struct AccountProfile: Codable {
    let accountId: String
    let email: String
    let reporterName: String
    let reporterPhone: String
    let reporterRole: ReporterRole
    let streetAddress: String
    let spotDescription: String
    let bezirk: String
    let createdAt: String
}

struct AuthResponse: Codable {
    let ok: Bool
    let account: AccountProfile
}

struct ForgotPasswordRequest: Codable {
    let action: String
    let email: String
}

struct ResetPasswordRequest: Codable {
    let action: String
    let email: String
    let code: String
    let newPassword: String
}

struct DeleteAccountRequest: Codable {
    let action: String
    let email: String
    let accountId: String
}

struct GenericOkResponse: Codable {
    let ok: Bool
    let message: String?
}

struct APIErrorResponse: Codable {
    let error: String
}

enum InputFormatters {
    static func stripDePhonePrefix(_ raw: String) -> String {
        raw.trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: #"^(?:\+49|0049)\s*"#, with: "", options: .regularExpression)
    }

    static func formatDePhone(_ localInput: String) -> String {
        let cleaned = localInput
            .replacingOccurrences(of: #"[^0-9\s-]"#, with: "", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: #"^0+"#, with: "", options: .regularExpression)
        return cleaned.isEmpty ? "" : "+49 \(cleaned)"
    }

    static func formatGermanPlateInput(_ raw: String, prev: String = "") -> String {
        var cleaned = raw.uppercased()
            .replacingOccurrences(of: #"\s+"#, with: "-", options: .regularExpression)
            .replacingOccurrences(of: #"[^A-ZÄÖÜ0-9-]"#, with: "", options: .regularExpression)
            .replacingOccurrences(of: #"-{2,}"#, with: "-", options: .regularExpression)
        if cleaned.count > prev.count {
            cleaned = cleaned.replacingOccurrences(
                of: #"^([A-ZÄÖÜ]{1,3}-[A-ZÄÖÜ]{1,2})(\d)"#,
                with: "$1-$2",
                options: .regularExpression
            )
        }
        return cleaned
    }
}

enum BerlinBezirke {
    static let all: [String] = [
        "Mitte",
        "Friedrichshain-Kreuzberg",
        "Charlottenburg-Wilmersdorf",
        "Pankow / Prenzlauer Berg",
        "Neukölln",
        "Tempelhof-Schöneberg",
        "Steglitz-Zehlendorf",
        "Lichtenberg",
        "Treptow-Köpenick",
        "Spandau",
        "Reinickendorf",
        "Marzahn-Hellersdorf"
    ]
}
