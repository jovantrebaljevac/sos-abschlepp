import Foundation
import Observation

@Observable
final class AppState {
    var lang: AppLang {
        didSet { UserDefaults.standard.set(lang.rawValue, forKey: "sos_lang") }
    }

    var stayLoggedIn: Bool {
        didSet { UserDefaults.standard.set(stayLoggedIn, forKey: "sos_stay_logged_in") }
    }

    var isAuthenticated: Bool {
        didSet { UserDefaults.standard.set(isAuthenticated && stayLoggedIn, forKey: "sos_is_authenticated") }
    }

    var accountId: String {
        didSet { UserDefaults.standard.set(accountId, forKey: "sos_account_id") }
    }

    var serverBaseUrl: String {
        didSet { UserDefaults.standard.set(serverBaseUrl, forKey: "sos_server_url") }
    }

    var streetAddress: String {
        didSet { UserDefaults.standard.set(streetAddress, forKey: "sos_street_address") }
    }

    var spotDescription: String {
        didSet { UserDefaults.standard.set(spotDescription, forKey: "sos_spot_description") }
    }

    var bezirk: String {
        didSet { UserDefaults.standard.set(bezirk, forKey: "sos_bezirk") }
    }

    var reporterRole: ReporterRole {
        didSet { UserDefaults.standard.set(reporterRole.rawValue, forKey: "sos_reporter_role") }
    }

    var reporterName: String {
        didSet { UserDefaults.standard.set(reporterName, forKey: "sos_reporter_name") }
    }

    var reporterEmail: String {
        didSet { UserDefaults.standard.set(reporterEmail, forKey: "sos_reporter_email") }
    }

    var reporterPhone: String {
        didSet { UserDefaults.standard.set(reporterPhone, forKey: "sos_reporter_phone") }
    }

    var selectedTab: Int = 0

    init() {
        let rawLang = UserDefaults.standard.string(forKey: "sos_lang") ?? "de"
        self.lang = AppLang(rawValue: rawLang) ?? .de
        self.stayLoggedIn = UserDefaults.standard.object(forKey: "sos_stay_logged_in") as? Bool ?? true
        self.accountId = UserDefaults.standard.string(forKey: "sos_account_id") ?? ""
        self.isAuthenticated =
            UserDefaults.standard.bool(forKey: "sos_is_authenticated") &&
            !(UserDefaults.standard.string(forKey: "sos_account_id") ?? "").isEmpty
        self.serverBaseUrl =
            UserDefaults.standard.string(forKey: "sos_server_url")
            ?? "https://sos-abschlepp.netlify.app"
        self.streetAddress =
            UserDefaults.standard.string(forKey: "sos_street_address") ?? ""
        self.spotDescription =
            UserDefaults.standard.string(forKey: "sos_spot_description") ?? ""
        self.bezirk =
            UserDefaults.standard.string(forKey: "sos_bezirk") ?? "Mitte"
        let rawRole = UserDefaults.standard.string(forKey: "sos_reporter_role") ?? "eigentuemer"
        self.reporterRole = ReporterRole(rawValue: rawRole) ?? .eigentuemer
        self.reporterName =
            UserDefaults.standard.string(forKey: "sos_reporter_name") ?? ""
        self.reporterEmail =
            UserDefaults.standard.string(forKey: "sos_reporter_email") ?? ""
        self.reporterPhone =
            UserDefaults.standard.string(forKey: "sos_reporter_phone") ?? ""
    }

    func applyAuthenticatedAccount(_ acc: AccountProfile, stayLoggedIn: Bool = true) {
        self.stayLoggedIn = stayLoggedIn
        self.accountId = acc.accountId
        self.reporterEmail = acc.email
        self.reporterName = acc.reporterName
        self.reporterPhone = acc.reporterPhone
        self.reporterRole = acc.reporterRole
        self.streetAddress = acc.streetAddress
        self.spotDescription = acc.spotDescription
        self.bezirk = acc.bezirk
        self.isAuthenticated = true
        self.selectedTab = 0
    }

    func logout() {
        self.isAuthenticated = false
        self.accountId = ""
    }

    func deleteLocalAccount() {
        self.isAuthenticated = false
        self.accountId = ""
        self.reporterEmail = ""
        self.reporterName = ""
        self.reporterPhone = ""
        self.streetAddress = ""
        self.spotDescription = ""
    }

    func t(_ de: String, _ en: String) -> String {
        lang == .de ? de : en
    }
}
