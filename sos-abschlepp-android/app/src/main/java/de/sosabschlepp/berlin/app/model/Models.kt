package de.sosabschlepp.berlin.app.model

import android.graphics.Bitmap
import de.sosabschlepp.berlin.app.state.AppState
import java.util.UUID

enum class AppLang(val rawValue: String) {
    DE("de"),
    EN("en");

    companion object {
        fun fromRaw(raw: String?): AppLang = if (raw == "en") EN else DE
    }
}

enum class ReporterRole(val rawValue: String) {
    EIGENTUEMER("eigentuemer"),
    MIETER("mieter"),
    HAUSVERWALTUNG("hausverwaltung");

    fun label(state: AppState): String = when (this) {
        EIGENTUEMER -> state.t("Eigentümer", "Owner")
        MIETER -> state.t("Mieter", "Tenant")
        HAUSVERWALTUNG -> state.t("Betreiber", "Operator")
    }

    companion object {
        fun fromRaw(raw: String?): ReporterRole = when (raw?.lowercase()) {
            "mieter" -> MIETER
            "hausverwaltung", "betreiber" -> HAUSVERWALTUNG
            else -> EIGENTUEMER
        }
    }
}

enum class EvidencePhotoKind(val rawValue: String) {
    PLATE_CLOSEUP("plate_closeup"),
    WIDE_FRONT("wide_front"),
    WIDE_BACK("wide_back"),
    WIDE_LEFT("wide_left"),
    WIDE_RIGHT("wide_right"),
    WIDE_CONTEXT("wide_context"),
    DAMAGE_OPTIONAL("damage_optional");

    fun label(state: AppState): String = when (this) {
        PLATE_CLOSEUP -> state.t("Nahaufnahme Fahrzeug & Kennzeichen", "Close-up Vehicle & Plate")
        WIDE_FRONT -> state.t("Vorne (Front & Schild)", "Front (Car & Sign)")
        WIDE_BACK -> state.t("Hinten (Heck & Linien)", "Back (Rear & Lines)")
        WIDE_LEFT -> state.t("Links (Linke Seite)", "Left Side")
        WIDE_RIGHT -> state.t("Rechts (Rechte Seite)", "Right Side")
        WIDE_CONTEXT -> state.t("Umgebung / Markierung / Schild", "Wide View / Marking / Sign")
        DAMAGE_OPTIONAL -> state.t("Optionales Zusatz-/Schadensfoto", "Optional Damage/Detail Photo")
    }
}

data class PhotoMetadataPayload(
    val kind: EvidencePhotoKind,
    val capturedAt: String,
    val gpsLat: Double,
    val gpsLng: Double,
    val gpsAccuracyM: Double?,
    val source: String
)

data class CapturedEvidence(
    val id: String = UUID.randomUUID().toString(),
    val kind: EvidencePhotoKind,
    val bitmap: Bitmap,
    val capturedAtMillis: Long,
    val gpsLat: Double?,
    val gpsLng: Double?,
    val gpsAccuracyM: Double?,
    val source: String
)

data class CreateCaseRequest(
    val streetAddress: String,
    val spotDescription: String,
    val bezirk: String,
    val reporterRole: ReporterRole,
    val reporterName: String,
    val reporterEmail: String,
    val reporterPhone: String,
    val sendCopyToReporter: Boolean,
    val licensePlate: String,
    val vehicleModel: String = "",
    val vehicleColor: String = "",
    val vehicleDescription: String,
    val violationNotes: String,
    val assignmentSignatureDataUrl: String,
    val signedAt: String,
    val contractVersion: String,
    val photos: List<String>,
    val photoMetadata: List<PhotoMetadataPayload>,
    val gpsLat: Double,
    val gpsLng: Double,
    val gpsAccuracyM: Double?,
    val truthfulDeclarationAccepted: Boolean,
    val falseReportClauseVersion: String
)

data class SignatureAuditLogResponse(
    val signedAt: String,
    val contractVersion: String,
    val ipAddress: String,
    val signatureSha256: String,
    val truthfulDeclarationAccepted: Boolean,
    val falseReportClauseVersion: String
)

data class CreatedCaseSummary(
    val id: String,
    val caseNumber: String,
    val status: String,
    val auditLog: SignatureAuditLogResponse?
)

data class PdfPhotoItem(
    val kindLabel: String,
    val bitmap: Bitmap,
    val lat: Double,
    val lng: Double,
    val timestampMillis: Long
)

data class CompletedCaseReceipt(
    val caseNumber: String,
    val licensePlate: String,
    val vehicleModel: String = "",
    val vehicleColor: String = "",
    val vehicleDescription: String,
    val streetAddress: String,
    val spotDescription: String,
    val bezirk: String,
    val reporterRoleLabel: String,
    val reporterName: String,
    val reporterEmail: String,
    val reporterPhone: String,
    val contractText: String,
    val auditLog: SignatureAuditLogResponse?,
    val signatureDataUrl: String,
    val photos: List<PdfPhotoItem>,
    val createdAtMillis: Long
)

data class YardInfoResponse(
    val found: Boolean?,
    val caseNumber: String?,
    val licensePlate: String?,
    val status: String?,
    val statusLabelDe: String?,
    val towedFromAddress: String?,
    val yardName: String,
    val yardAddress: String,
    val yardPhone: String,
    val yardHours: String,
    val baseFeeEur: Int?,
    val dailyStorageEur: Int?,
    val paymentMethods: List<String>?
)

data class ObjectionRequest(
    val caseNumberOrPlate: String,
    val driverName: String,
    val driverEmail: String,
    val driverPhone: String,
    val reason: String
)

data class ObjectionResponse(
    val ok: Boolean,
    val objectionId: String,
    val message: String
)

data class RegisterAccountRequest(
    val email: String,
    val password: String,
    val reporterName: String,
    val reporterPhone: String,
    val reporterRole: ReporterRole,
    val streetAddress: String,
    val spotDescription: String,
    val bezirk: String
)

data class AccountProfile(
    val accountId: String,
    val email: String,
    val reporterName: String,
    val reporterPhone: String,
    val reporterRole: ReporterRole,
    val streetAddress: String,
    val spotDescription: String,
    val bezirk: String,
    val createdAt: String
)

object BerlinBezirke {
    val all: List<String> = listOf(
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
    )
}
