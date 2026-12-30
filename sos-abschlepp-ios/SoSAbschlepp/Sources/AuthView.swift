import SwiftUI

enum AuthMode: String, CaseIterable {
    case register
    case login
}

struct AuthView: View {
    @Bindable var state: AppState

    @State private var mode: AuthMode = .register
    @State private var email: String = ""
    @State private var password: String = ""
    @State private var fullName: String = ""
    @State private var phone: String = ""
    @State private var role: ReporterRole = .eigentuemer
    @State private var streetAddress: String = ""
    @State private var spotDescription: String = ""
    @State private var bezirk: String = "Mitte"
    @State private var acceptedTerms: Bool = false

    // Password reset states
    @State private var showResetFlow = false
    @State private var resetCodeSent = false
    @State private var resetCode = ""
    @State private var resetNewPassword = ""
    @State private var resetStatusMsg: String?

    @State private var loading = false
    @State private var errorMsg: String?
    @State private var showSettings = false
    @State private var showLegal = false
    @State private var showDriverLookup = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    headerBanner

                    Picker("Mode", selection: $mode) {
                        Text(state.t("Anmelden", "Sign In")).tag(AuthMode.login)
                        Text(state.t("Registrieren", "Register")).tag(AuthMode.register)
                    }
                    .pickerStyle(.segmented)

                    if mode == .register {
                        registerCard
                    } else {
                        loginCard
                    }

                    Button {
                        showDriverLookup = true
                    } label: {
                        HStack {
                            Image(systemName: "car.fill")
                            Text(
                                state.t(
                                    "Auto abgeschleppt? Zur Fahrzeug-Abfrage",
                                    "Car towed? Open Driver Lookup"
                                )
                            )
                        }
                        .font(.caption.weight(.semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .background(Color.white.opacity(0.05))
                        .foregroundStyle(.secondary)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }
                .padding()
            }
            .background(Color(red: 0.024, green: 0.035, blue: 0.075).ignoresSafeArea())
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Picker("Lang", selection: $state.lang) {
                        Text("DE").tag(AppLang.de)
                        Text("EN").tag(AppLang.en)
                    }
                    .pickerStyle(.segmented)
                    .frame(width: 96)
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showSettings = true
                    } label: {
                        Image(systemName: "gearshape")
                            .foregroundStyle(.amberAccent)
                    }
                }
            }
            .sheet(isPresented: $showSettings) {
                SettingsSheet(state: state)
            }
            .sheet(isPresented: $showLegal) {
                LegalSheet(state: state)
            }
            .sheet(isPresented: $showDriverLookup) {
                LookupView(state: state)
            }
            .onAppear {
                if email.isEmpty { email = state.reporterEmail }
                if fullName.isEmpty { fullName = state.reporterName }
                if phone.isEmpty { phone = InputFormatters.stripDePhonePrefix(state.reporterPhone) }
                if streetAddress.isEmpty { streetAddress = state.streetAddress }
                if spotDescription.isEmpty { spotDescription = state.spotDescription }
            }
        }
    }

    private var headerBanner: some View {
        VStack(alignment: .leading, spacing: 12) {
            Image("SoSLogo")
                .resizable()
                .scaledToFit()
                .frame(maxWidth: .infinity, maxHeight: 150)
                .background(Color.black)
                .clipShape(RoundedRectangle(cornerRadius: 14))
                .overlay(
                    RoundedRectangle(cornerRadius: 14)
                        .stroke(Color.amberAccent.opacity(0.35), lineWidth: 1)
                )

            Text(
                state.t(
                    "Bitte melden Sie sich an oder registrieren Sie sich einmalig, damit Ihre § 398 BGB Abtretungs-PDFs und Einsatz-Updates Ihrem Konto zugeordnet werden.",
                    "Please sign in or register once so your § 398 BGB PDF contracts and dispatch updates are securely linked to your account."
                )
            )
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 18))
    }

    private var registerCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(state.t("Neues Konto registrieren", "Register New Account"))
                .font(.title3.weight(.bold))
                .foregroundStyle(.white)

            VStack(alignment: .leading, spacing: 6) {
                Text(state.t("Ihr Status / Besitzrecht *", "Your Status / Authorization *"))
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Picker("Role", selection: $role) {
                    ForEach(ReporterRole.allCases, id: \.self) { r in
                        Text(r.label(state)).tag(r)
                    }
                }
                .pickerStyle(.segmented)
            }

            TextField(state.t("Vollständiger Name *", "Full Name *"), text: $fullName)
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            TextField(state.t("E-Mail-Adresse *", "Email Address *"), text: $email)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            HStack(spacing: 8) {
                Text("+49")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(.amberAccent)
                    .padding(.leading, 12)
                TextField(
                    state.t("176 1234567 *", "176 1234567 *"),
                    text: Binding(
                        get: { phone },
                        set: { phone = InputFormatters.stripDePhonePrefix($0) }
                    )
                )
                .keyboardType(.phonePad)
                .padding(.vertical, 12)
                .padding(.trailing, 12)
                .foregroundStyle(.white)
            }
            .background(Color.white.opacity(0.06))
            .clipShape(RoundedRectangle(cornerRadius: 12))

            SecureField(state.t("Passwort (min. 6 Zeichen) *", "Password (min. 6 chars) *"), text: $password)
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            TextField(state.t("Wohnadresse (Straße & Hausnr.) *", "Home Address (Street & No.) *"), text: $streetAddress)
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            TextField(state.t("Wohnort / PLZ (z. B. 10627 Berlin) *", "City / ZIP (e.g. 10627 Berlin) *"), text: $spotDescription)
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            Picker(state.t("Bezirk", "District"), selection: $bezirk) {
                ForEach(BerlinBezirke.all, id: \.self) { b in
                    Text("Berlin — \(b)").tag(b)
                }
            }
            .pickerStyle(.menu)
            .tint(.white)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(8)
            .background(Color.white.opacity(0.06))
            .clipShape(RoundedRectangle(cornerRadius: 12))

            Toggle(isOn: $acceptedTerms) {
                Text(
                    state.t(
                        "Ich akzeptiere die AGB & Datenschutzhinweise (DSGVO) und bestätige meine Berechtigung für den angegebenen Stellplatz.",
                        "I accept the Terms (AGB) & Privacy Policy (GDPR) and confirm authorization for the registered space."
                    )
                )
                .font(.caption)
                .foregroundStyle(.white)
            }
            .tint(.amberAccent)

            Button {
                showLegal = true
            } label: {
                Label(
                    state.t("AGB & Datenschutz lesen", "Read Terms & Privacy"),
                    systemImage: "doc.text"
                )
                .font(.caption.weight(.semibold))
                .foregroundStyle(.amberAccent)
            }

            if let errorMsg {
                Text(errorMsg)
                    .font(.footnote)
                    .foregroundStyle(.red)
            }

            Button {
                Task { await handleRegister() }
            } label: {
                HStack {
                    if loading { ProgressView().tint(.black) }
                    Text(
                        loading
                            ? state.t("Konto wird erstellt...", "Creating account...")
                            : state.t("Registrieren & Anmelden", "Register & Sign In")
                    )
                }
                .font(.headline.weight(.bold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 15)
                .background(Color.amberAccent)
                .foregroundStyle(.black)
                .clipShape(RoundedRectangle(cornerRadius: 14))
            }
            .disabled(loading)
        }
        .padding()
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private var loginCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(state.t("Mit bestehendem Konto anmelden", "Sign In to Your Account"))
                .font(.title3.weight(.bold))
                .foregroundStyle(.white)

            TextField(state.t("E-Mail-Adresse *", "Email Address *"), text: $email)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            if !showResetFlow {
                SecureField(state.t("Passwort *", "Password *"), text: $password)
                    .padding(12)
                    .background(Color.white.opacity(0.06))
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 12))

                Button {
                    errorMsg = nil
                    resetStatusMsg = nil
                    showResetFlow = true
                } label: {
                    Text(state.t("Passwort vergessen?", "Forgot password?"))
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.amberAccent)
                }
            } else {
                VStack(alignment: .leading, spacing: 10) {
                    Text(
                        state.t(
                            "Passwort zurücksetzen (6-stelliger E-Mail-Code)",
                            "Reset Password (6-digit email code)"
                        )
                    )
                    .font(.caption.weight(.bold))
                    .foregroundStyle(.amberAccent)

                    if resetCodeSent {
                        TextField(state.t("6-stelliger Reset-Code *", "6-digit Reset Code *"), text: $resetCode)
                            .keyboardType(.numberPad)
                            .padding(12)
                            .background(Color.white.opacity(0.06))
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 12))

                        SecureField(state.t("Neues Passwort (min. 6 Zeichen) *", "New Password (min. 6 chars) *"), text: $resetNewPassword)
                            .padding(12)
                            .background(Color.white.opacity(0.06))
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    if let resetStatusMsg {
                        Text(resetStatusMsg)
                            .font(.caption)
                            .foregroundStyle(.green)
                    }

                    HStack(spacing: 10) {
                        Button {
                            showResetFlow = false
                            resetCodeSent = false
                            resetStatusMsg = nil
                            errorMsg = nil
                        } label: {
                            Text(state.t("Zurück", "Back"))
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 14)
                                .padding(.vertical, 12)
                                .background(Color.white.opacity(0.08))
                                .foregroundStyle(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                        }

                        Button {
                            Task {
                                if resetCodeSent {
                                    await handleConfirmReset()
                                } else {
                                    await handleSendResetCode()
                                }
                            }
                        } label: {
                            Text(
                                resetCodeSent
                                    ? state.t("Passwort speichern", "Save New Password")
                                    : state.t("Code per E-Mail senden", "Send Reset Code")
                            )
                            .font(.caption.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.amberAccent)
                            .foregroundStyle(.black)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                        .disabled(loading)
                    }
                }
                .padding(12)
                .background(Color.white.opacity(0.05))
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            if let errorMsg {
                Text(errorMsg)
                    .font(.footnote)
                    .foregroundStyle(.red)
            }

            if !showResetFlow {
                Button {
                    Task { await handleLogin() }
                } label: {
                    HStack {
                        if loading { ProgressView().tint(.black) }
                        Text(
                            loading
                                ? state.t("Anmeldung...", "Signing in...")
                                : state.t("Anmelden", "Sign In")
                        )
                    }
                    .font(.headline.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(Color.amberAccent)
                    .foregroundStyle(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
                .disabled(loading)
            }
        }
        .padding()
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private func handleRegister() async {
        errorMsg = nil
        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanPhone = InputFormatters.formatDePhone(phone)
        let cleanAddr = streetAddress.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanSpot = spotDescription.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !cleanName.isEmpty, !cleanEmail.isEmpty, !cleanPhone.isEmpty,
              !cleanAddr.isEmpty, !cleanSpot.isEmpty else {
            errorMsg = state.t(
                "Bitte alle Pflichtfelder inklusive Adresse und Stellplatz ausfüllen.",
                "Please fill in all mandatory fields including address and spot."
            )
            return
        }
        guard password.count >= 6 else {
            errorMsg = state.t(
                "Passwort muss mindestens 6 Zeichen lang sein.",
                "Password must be at least 6 characters."
            )
            return
        }
        guard acceptedTerms else {
            errorMsg = state.t(
                "Bitte AGB & Datenschutz akzeptieren.",
                "Please accept Terms & Privacy Policy."
            )
            return
        }

        loading = true
        defer { loading = false }

        do {
            let profile = try await APIClient(baseUrl: state.serverBaseUrl).registerAccount(
                RegisterAccountRequest(
                    action: "register",
                    email: cleanEmail,
                    password: password,
                    reporterName: cleanName,
                    reporterPhone: cleanPhone,
                    reporterRole: role,
                    streetAddress: cleanAddr,
                    spotDescription: cleanSpot,
                    bezirk: bezirk
                )
            )
            state.applyAuthenticatedAccount(profile)
        } catch {
            errorMsg = error.localizedDescription
        }
    }

    private func handleLogin() async {
        errorMsg = nil
        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleanEmail.isEmpty, !password.isEmpty else {
            errorMsg = state.t(
                "Bitte E-Mail und Passwort eingeben.",
                "Please enter email and password."
            )
            return
        }

        loading = true
        defer { loading = false }

        do {
            let profile = try await APIClient(baseUrl: state.serverBaseUrl).loginAccount(
                email: cleanEmail,
                password: password
            )
            state.applyAuthenticatedAccount(profile)
        } catch {
            errorMsg = error.localizedDescription
        }
    }

    private func handleSendResetCode() async {
        errorMsg = nil
        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleanEmail.isEmpty else {
            errorMsg = state.t("Bitte E-Mail-Adresse eingeben.", "Please enter your email address.")
            return
        }
        loading = true
        defer { loading = false }
        do {
            let msg = try await APIClient(baseUrl: state.serverBaseUrl).requestPasswordReset(email: cleanEmail)
            resetStatusMsg = msg
            resetCodeSent = true
        } catch {
            errorMsg = error.localizedDescription
        }
    }

    private func handleConfirmReset() async {
        errorMsg = nil
        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !resetCode.isEmpty, resetNewPassword.count >= 6 else {
            errorMsg = state.t(
                "Bitte Reset-Code und neues Passwort (min. 6 Zeichen) eingeben.",
                "Please enter reset code and new password (min. 6 chars)."
            )
            return
        }
        loading = true
        defer { loading = false }
        do {
            let profile = try await APIClient(baseUrl: state.serverBaseUrl).confirmPasswordReset(
                email: cleanEmail,
                code: resetCode,
                newPassword: resetNewPassword
            )
            state.applyAuthenticatedAccount(profile)
        } catch {
            errorMsg = error.localizedDescription
        }
    }
}
