package de.sosabschlepp.berlin.app.state

import android.content.Context
import android.content.SharedPreferences
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import de.sosabschlepp.berlin.app.model.AccountProfile
import de.sosabschlepp.berlin.app.model.AppLang
import de.sosabschlepp.berlin.app.model.ReporterRole

class AppState(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences("sos_abschlepp_prefs", Context.MODE_PRIVATE)

    var lang by mutableStateOf(AppLang.fromRaw(prefs.getString("sos_lang", "de")))
        private set

    var accountId by mutableStateOf(prefs.getString("sos_account_id", "") ?: "")
        private set

    var isAuthenticated by mutableStateOf(
        prefs.getBoolean("sos_is_authenticated", false) &&
            !(prefs.getString("sos_account_id", "") ?: "").isEmpty()
    )
        private set

    var serverBaseUrl by mutableStateOf(
        prefs.getString("sos_server_url", null) ?: "https://sos-abschlepp.netlify.app"
    )
        private set

    var streetAddress by mutableStateOf(prefs.getString("sos_street_address", "") ?: "")
        private set

    var spotDescription by mutableStateOf(prefs.getString("sos_spot_description", "") ?: "")
        private set

    var bezirk by mutableStateOf(prefs.getString("sos_bezirk", "Mitte") ?: "Mitte")
        private set

    var reporterRole by mutableStateOf(
        ReporterRole.fromRaw(prefs.getString("sos_reporter_role", "eigentuemer"))
    )
        private set

    var reporterName by mutableStateOf(prefs.getString("sos_reporter_name", "") ?: "")
        private set

    var reporterEmail by mutableStateOf(prefs.getString("sos_reporter_email", "") ?: "")
        private set

    var reporterPhone by mutableStateOf(prefs.getString("sos_reporter_phone", "") ?: "")
        private set

    var selectedTab by mutableIntStateOf(0)

    fun updateLang(newLang: AppLang) {
        lang = newLang
        prefs.edit().putString("sos_lang", newLang.rawValue).apply()
    }

    fun updateServerBaseUrl(url: String) {
        serverBaseUrl = url
        prefs.edit().putString("sos_server_url", url).apply()
    }

    fun updateStreetAddress(value: String) {
        streetAddress = value
        prefs.edit().putString("sos_street_address", value).apply()
    }

    fun updateSpotDescription(value: String) {
        spotDescription = value
        prefs.edit().putString("sos_spot_description", value).apply()
    }

    fun updateBezirk(value: String) {
        bezirk = value
        prefs.edit().putString("sos_bezirk", value).apply()
    }

    fun updateReporterRole(value: ReporterRole) {
        reporterRole = value
        prefs.edit().putString("sos_reporter_role", value.rawValue).apply()
    }

    fun updateReporterName(value: String) {
        reporterName = value
        prefs.edit().putString("sos_reporter_name", value).apply()
    }

    fun updateReporterEmail(value: String) {
        reporterEmail = value
        prefs.edit().putString("sos_reporter_email", value).apply()
    }

    fun updateReporterPhone(value: String) {
        reporterPhone = value
        prefs.edit().putString("sos_reporter_phone", value).apply()
    }

    fun applyAuthenticatedAccount(acc: AccountProfile, stayLoggedIn: Boolean = true) {
        accountId = acc.accountId
        reporterEmail = acc.email
        reporterName = acc.reporterName
        reporterPhone = acc.reporterPhone
        reporterRole = acc.reporterRole
        streetAddress = acc.streetAddress
        spotDescription = acc.spotDescription
        bezirk = acc.bezirk
        isAuthenticated = true
        selectedTab = 0

        prefs.edit()
            .putString("sos_account_id", acc.accountId)
            .putString("sos_reporter_email", acc.email)
            .putString("sos_reporter_name", acc.reporterName)
            .putString("sos_reporter_phone", acc.reporterPhone)
            .putString("sos_reporter_role", acc.reporterRole.rawValue)
            .putString("sos_street_address", acc.streetAddress)
            .putString("sos_spot_description", acc.spotDescription)
            .putString("sos_bezirk", acc.bezirk)
            .putBoolean("sos_is_authenticated", stayLoggedIn)
            .apply()
    }

    fun logout() {
        isAuthenticated = false
        selectedTab = 0
        prefs.edit().putBoolean("sos_is_authenticated", false).apply()
    }

    fun deleteLocalAccount() {
        isAuthenticated = false
        accountId = ""
        reporterName = ""
        reporterEmail = ""
        reporterPhone = ""
        streetAddress = ""
        spotDescription = ""
        bezirk = "Mitte"
        reporterRole = ReporterRole.EIGENTUEMER
        selectedTab = 0

        prefs.edit()
            .putBoolean("sos_is_authenticated", false)
            .remove("sos_account_id")
            .remove("sos_reporter_name")
            .remove("sos_reporter_email")
            .remove("sos_reporter_phone")
            .remove("sos_street_address")
            .remove("sos_spot_description")
            .putString("sos_bezirk", "Mitte")
            .putString("sos_reporter_role", ReporterRole.EIGENTUEMER.rawValue)
            .apply()
    }

    fun t(de: String, en: String): String = if (lang == AppLang.DE) de else en
}
