package de.sosabschlepp.berlin.app.network

import de.sosabschlepp.berlin.app.model.AccountProfile
import de.sosabschlepp.berlin.app.model.CreateCaseRequest
import de.sosabschlepp.berlin.app.model.CreatedCaseSummary
import de.sosabschlepp.berlin.app.model.ObjectionRequest
import de.sosabschlepp.berlin.app.model.ObjectionResponse
import de.sosabschlepp.berlin.app.model.RegisterAccountRequest
import de.sosabschlepp.berlin.app.model.ReporterRole
import de.sosabschlepp.berlin.app.model.SignatureAuditLogResponse
import de.sosabschlepp.berlin.app.model.YardInfoResponse
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class APIClientException(message: String) : Exception(message)

class APIClient(private val baseUrl: String) {

    private fun buildUrl(path: String): URL {
        val cleaned = baseUrl.trim().trimEnd('/')
        if (cleaned.isEmpty() || (!cleaned.startsWith("http://") && !cleaned.startsWith("https://"))) {
            throw APIClientException("Ungültige Server-Adresse.")
        }
        return URL("$cleaned$path")
    }

    private fun requestJson(
        method: String,
        path: String,
        body: JSONObject? = null,
        timeoutMs: Int = 15000
    ): JSONObject {
        val conn = (buildUrl(path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = timeoutMs
            readTimeout = timeoutMs
            setRequestProperty("Accept", "application/json")
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=UTF-8")
            }
        }

        try {
            if (body != null) {
                conn.outputStream.use { os ->
                    os.write(body.toString().toByteArray(Charsets.UTF_8))
                }
            }

            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.use {
                BufferedReader(InputStreamReader(it, Charsets.UTF_8)).readText()
            } ?: ""

            if (code !in 200..299) {
                val errMsg = runCatching {
                    JSONObject(text).optString("error").takeIf { it.isNotBlank() }
                }.getOrNull()
                throw APIClientException(errMsg ?: "Server-Fehler ($code)")
            }

            return if (text.isBlank()) JSONObject() else JSONObject(text)
        } catch (e: APIClientException) {
            throw e
        } catch (e: Exception) {
            throw APIClientException(e.localizedMessage ?: "Verbindung zum Server fehlgeschlagen.")
        } finally {
            conn.disconnect()
        }
    }

    suspend fun ping(): Boolean = withContext(Dispatchers.IO) {
        val conn = (buildUrl("/api/lookup").openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 5000
            readTimeout = 5000
        }
        try {
            conn.responseCode in 200..299
        } finally {
            conn.disconnect()
        }
    }

    suspend fun submitCase(req: CreateCaseRequest): CreatedCaseSummary = withContext(Dispatchers.IO) {
        val photosArr = JSONArray().apply { req.photos.forEach { put(it) } }
        val metaArr = JSONArray().apply {
            req.photoMetadata.forEach { m ->
                put(
                    JSONObject().apply {
                        put("kind", m.kind.rawValue)
                        put("capturedAt", m.capturedAt)
                        put("gpsLat", m.gpsLat)
                        put("gpsLng", m.gpsLng)
                        if (m.gpsAccuracyM != null) put("gpsAccuracyM", m.gpsAccuracyM)
                        put("source", m.source)
                    }
                )
            }
        }

        val payload = JSONObject().apply {
            put("streetAddress", req.streetAddress)
            put("spotDescription", req.spotDescription)
            put("bezirk", req.bezirk)
            put("reporterRole", req.reporterRole.rawValue)
            put("reporterName", req.reporterName)
            put("reporterEmail", req.reporterEmail)
            put("reporterPhone", req.reporterPhone)
            put("sendCopyToReporter", req.sendCopyToReporter)
            put("licensePlate", req.licensePlate)
            if (req.vehicleModel.isNotBlank()) put("vehicleModel", req.vehicleModel)
            if (req.vehicleColor.isNotBlank()) put("vehicleColor", req.vehicleColor)
            put("vehicleDescription", req.vehicleDescription)
            put("violationNotes", req.violationNotes)
            put("assignmentSignatureDataUrl", req.assignmentSignatureDataUrl)
            put("signedAt", req.signedAt)
            put("contractVersion", req.contractVersion)
            put("photos", photosArr)
            put("photoMetadata", metaArr)
            put("gpsLat", req.gpsLat)
            put("gpsLng", req.gpsLng)
            if (req.gpsAccuracyM != null) put("gpsAccuracyM", req.gpsAccuracyM)
            put("truthfulDeclarationAccepted", req.truthfulDeclarationAccepted)
            put("falseReportClauseVersion", req.falseReportClauseVersion)
        }

        val res = requestJson("POST", "/api/cases", payload, timeoutMs = 35000)
        val c = res.getJSONObject("case")
        val auditJson = c.optJSONObject("auditLog")
        val audit = auditJson?.let {
            SignatureAuditLogResponse(
                signedAt = it.optString("signedAt"),
                contractVersion = it.optString("contractVersion"),
                ipAddress = it.optString("ipAddress"),
                signatureSha256 = it.optString("signatureSha256"),
                truthfulDeclarationAccepted = it.optBoolean("truthfulDeclarationAccepted", true),
                falseReportClauseVersion = it.optString("falseReportClauseVersion")
            )
        }

        CreatedCaseSummary(
            id = c.optString("id"),
            caseNumber = c.optString("caseNumber"),
            status = c.optString("status"),
            auditLog = audit
        )
    }

    suspend fun fetchYardInfo(query: String? = null, ort: String? = null): YardInfoResponse =
        withContext(Dispatchers.IO) {
            val params = mutableListOf<String>()
            query?.trim()?.takeIf { it.isNotEmpty() }?.let {
                params += "q=${URLEncoder.encode(it, "UTF-8")}"
            }
            ort?.trim()?.takeIf { it.isNotEmpty() }?.let {
                params += "ort=${URLEncoder.encode(it, "UTF-8")}"
            }
            val suffix = if (params.isEmpty()) "/api/lookup" else "/api/lookup?${params.joinToString("&")}"
            val res = requestJson("GET", suffix, null, timeoutMs = 8000)

            val methods = res.optJSONArray("paymentMethods")?.let { arr ->
                List(arr.length()) { idx -> arr.optString(idx) }.filter { it.isNotBlank() }
            }

            YardInfoResponse(
                found = if (res.has("found")) res.optBoolean("found") else null,
                caseNumber = res.optString("caseNumber").takeIf { it.isNotBlank() },
                licensePlate = res.optString("licensePlate").takeIf { it.isNotBlank() },
                status = res.optString("status").takeIf { it.isNotBlank() },
                statusLabelDe = res.optString("statusLabelDe").takeIf { it.isNotBlank() },
                towedFromAddress = res.optString("towedFromAddress").takeIf { it.isNotBlank() },
                yardName = res.optString("yardName", "SOS Abschlepp Verwahrhof Berlin-Lichtenberg"),
                yardAddress = res.optString("yardAddress", "Herzbergstraße 84, 10365 Berlin"),
                yardPhone = res.optString("yardPhone", "+381641211193"),
                yardHours = res.optString("yardHours", "Mo–So 00:00–24:00 (24/7 nach Anruf)"),
                baseFeeEur = if (res.has("baseFeeEur")) res.optInt("baseFeeEur") else null,
                dailyStorageEur = if (res.has("dailyStorageEur")) res.optInt("dailyStorageEur") else null,
                paymentMethods = methods
            )
        }

    suspend fun submitObjection(req: ObjectionRequest): ObjectionResponse =
        withContext(Dispatchers.IO) {
            val payload = JSONObject().apply {
                put("caseNumberOrPlate", req.caseNumberOrPlate)
                put("driverName", req.driverName)
                put("driverEmail", req.driverEmail)
                put("driverPhone", req.driverPhone)
                put("reason", req.reason)
            }
            val res = requestJson("POST", "/api/lookup", payload, timeoutMs = 12000)
            ObjectionResponse(
                ok = res.optBoolean("ok", true),
                objectionId = res.optString("objectionId"),
                message = res.optString("message")
            )
        }

    suspend fun registerAccount(req: RegisterAccountRequest): AccountProfile =
        withContext(Dispatchers.IO) {
            val payload = JSONObject().apply {
                put("action", "register")
                put("email", req.email)
                put("password", req.password)
                put("reporterName", req.reporterName)
                put("reporterPhone", req.reporterPhone)
                put("reporterRole", req.reporterRole.rawValue)
                put("streetAddress", req.streetAddress)
                put("spotDescription", req.spotDescription)
                put("bezirk", req.bezirk)
            }
            val res = requestJson("POST", "/api/auth", payload)
            parseAccount(res.getJSONObject("account"))
        }

    suspend fun loginAccount(email: String, password: String): AccountProfile =
        withContext(Dispatchers.IO) {
            val payload = JSONObject().apply {
                put("action", "login")
                put("email", email)
                put("password", password)
            }
            val res = requestJson("POST", "/api/auth", payload)
            parseAccount(res.getJSONObject("account"))
        }

    suspend fun requestPasswordReset(email: String): String = withContext(Dispatchers.IO) {
        val payload = JSONObject().apply {
            put("action", "forgot")
            put("email", email)
        }
        val res = requestJson("POST", "/api/auth", payload)
        res.optString("message").takeIf { it.isNotBlank() } ?: "Reset-Code gesendet."
    }

    suspend fun confirmPasswordReset(email: String, code: String, newPassword: String): AccountProfile =
        withContext(Dispatchers.IO) {
            val payload = JSONObject().apply {
                put("action", "reset")
                put("email", email)
                put("code", code)
                put("newPassword", newPassword)
            }
            val res = requestJson("POST", "/api/auth", payload)
            parseAccount(res.getJSONObject("account"))
        }

    suspend fun deleteAccount(email: String, accountId: String) = withContext(Dispatchers.IO) {
        val payload = JSONObject().apply {
            put("action", "delete")
            put("email", email)
            put("accountId", accountId)
        }
        requestJson("POST", "/api/auth", payload)
        Unit
    }

    private fun parseAccount(obj: JSONObject): AccountProfile = AccountProfile(
        accountId = obj.optString("accountId"),
        email = obj.optString("email"),
        reporterName = obj.optString("reporterName"),
        reporterPhone = obj.optString("reporterPhone"),
        reporterRole = ReporterRole.fromRaw(obj.optString("reporterRole")),
        streetAddress = obj.optString("streetAddress"),
        spotDescription = obj.optString("spotDescription"),
        bezirk = obj.optString("bezirk"),
        createdAt = obj.optString("createdAt")
    )
}
