import SwiftUI

enum AuthMode: String, CaseIterable {
    case login
    case register
}

struct AuthView: View {
    @Bindable var state: AppState

    @State private var mode: AuthMode = .login
    @State private var email: String = ""
    @State private var password: String = ""
    @State private var passwordVisible: Bool = false
    @State private var stayLoggedIn: Bool = true

    @State private var fullName: String = ""
    @State private var phone: String = "+49 "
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
    @State private var activeLegalTab: LegalTab?

    var body: some View {
        NavigationStack {
            GeometryReader { geo in
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        if mode == .login {
                            Spacer(minLength: 10)
                        }

                        logoBanner

                        if mode == .login {
                            Spacer(minLength: 10)
                            taglineAndBar
                            loginSection
                            Spacer(minLength: 10)
                        } else {
                            taglineAndBar
                            registerSection
                        }
                    }
                    .padding(.horizontal, 20)
                    .padding(.vertical, 10)
                    .frame(maxWidth: .infinity, minHeight: geo.size.height)
                }
            }
            .background(Color(red: 0.024, green: 0.035, blue: 0.075).ignoresSafeArea())
            .safeAreaInset(edge: .bottom) {
                bottomLegalBar
            }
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
            .sheet(item: $activeLegalTab) { tab in
                LegalSheet(state: state, selectedTab: tab)
            }
            .onAppear {
                if email.isEmpty { email = state.reporterEmail }
                if fullName.isEmpty { fullName = state.reporterName }
                if !state.reporterPhone.isEmpty { phone = state.reporterPhone }
                if streetAddress.isEmpty { streetAddress = state.streetAddress }
                if spotDescription.isEmpty { spotDescription = state.spotDescription }
            }
        }
    }

    private var bannerTitle: String {
        if showResetFlow {
            return state.t("Passwort zurücksetzen", "Reset Password")
        }
        return mode == .login
            ? state.t("Login", "Login")
            : state.t("Registrieren", "Register")
    }

    private var logoBanner: some View {
        Image("SoSLogo")
            .resizable()
            .scaledToFit()
            .frame(maxWidth: .infinity, maxHeight: 132)
            .padding(.vertical, 8)
            .background(Color.black)
            .clipShape(RoundedRectangle(cornerRadius: 14))
            .overlay(
                RoundedRectangle(cornerRadius: 14)
                    .stroke(Color.amberAccent.opacity(0.25), lineWidth: 1)
            )
    }

    private var taglineAndBar: some View {
        VStack(spacing: 10) {
            Text(
                state.t(
                    "Falschparker kostenlos abschleppen lassen",
                    "Have illegal parkers towed for free"
                )
            )
            .font(.subheadline.weight(.bold))
            .foregroundStyle(.amberAccent)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)

            HStack {
                Text(bannerTitle)
                    .font(.headline.weight(.heavy))
                    .foregroundStyle(.black)
                Spacer()
                Image(systemName: "car.side.fill")
                    .foregroundStyle(.black.opacity(0.75))
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 11)
            .background(Color.amberAccent)
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
    }

    private var loginSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 5) {
                Text(state.t("E-Mail-Adresse", "Email Address"))
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                TextField(state.t("E-Mail-Adresse", "Email Address"), text: $email)
                    .keyboardType(.emailAddress)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .padding(13)
                    .background(Color.white.opacity(0.06))
                    .overlay(
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(Color.white.opacity(0.18), lineWidth: 1)
                    )
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            if !showResetFlow {
                VStack(alignment: .leading, spacing: 5) {
                    Text(state.t("Passwort", "Password"))
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.secondary)
                    HStack {
                        Group {
                            if passwordVisible {
                                TextField(state.t("Passwort", "Password"), text: $password)
                            } else {
                                SecureField(state.t("Passwort", "Password"), text: $password)
                            }
                        }
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .foregroundStyle(.white)

                        Button {
                            passwordVisible.toggle()
                        } label: {
                            Image(systemName: passwordVisible ? "eye.slash" : "eye")
                                .foregroundStyle(.secondary)
                        }
                    }
                    .padding(13)
                    .background(Color.white.opacity(0.06))
                    .overlay(
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(Color.white.opacity(0.18), lineWidth: 1)
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }

                HStack {
                    Spacer()
                    Button {
                        errorMsg = nil
                        resetStatusMsg = nil
                        showResetFlow = true
                    } label: {
                        Text(state.t("Passwort vergessen?", "Forgot password?"))
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(.amberAccent)
                    }
                }

                Button {
                    stayLoggedIn.toggle()
                } label: {
                    HStack(spacing: 10) {
                        Image(systemName: stayLoggedIn ? "checkmark.square.fill" : "square")
                            .font(.title3)
                            .foregroundStyle(stayLoggedIn ? Color.amberAccent : Color.secondary)
                        Text(state.t("Angemeldet bleiben", "Stay signed in"))
                            .font(.subheadline)
                            .foregroundStyle(.white)
                    }
                }
                .padding(.vertical, 2)

                if let errorMsg {
                    Text(errorMsg)
                        .font(.footnote)
                        .foregroundStyle(.red)
                }

                HStack {
                    Spacer()
                    Button {
                        Task { await handleLogin() }
                    } label: {
                        HStack {
                            if loading { ProgressView().tint(.black) }
                            Text(
                                loading
                                    ? state.t("ANMELDUNG...", "SIGNING IN...")
                                    : state.t("ANMELDEN", "SIGN IN")
                            )
                        }
                        .font(.subheadline.weight(.heavy))
                        .frame(minWidth: 210)
                        .padding(.vertical, 14)
                        .background(Color.amberAccent)
                        .foregroundStyle(.black)
                        .clipShape(Capsule())
                    }
                    .disabled(loading)
                    Spacer()
                }
                .padding(.top, 6)

                HStack(spacing: 4) {
                    Spacer()
                    Text(state.t("Noch kein Konto?", "No account yet?"))
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                    Button {
                        errorMsg = nil
                        mode = .register
                    } label: {
                        Text(state.t("JETZT REGISTRIEREN!", "REGISTER NOW!"))
                            .font(.footnote.weight(.heavy))
                            .underline()
                            .foregroundStyle(.amberAccent)
                    }
                    Spacer()
                }
                .padding(.top, 8)
            } else {
                VStack(alignment: .leading, spacing: 10) {
                    Text(
                        state.t(
                            "Wir senden Ihnen einen 6-stelligen Reset-Code per E-Mail.",
                            "We will send a 6-digit reset code to your email."
                        )
                    )
                    .font(.caption)
                    .foregroundStyle(.secondary)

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

                    if let errorMsg {
                        Text(errorMsg)
                            .font(.footnote)
                            .foregroundStyle(.red)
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
                                    : state.t("Reset-Code senden", "Send Reset Code")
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
        }
        .padding(.top, 6)
    }

    private var registerSection: some View {
        VStack(alignment: .leading, spacing: 12) {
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

            TextField(state.t("Handynummer (z. B. +49 / +41) *", "Mobile Number (e.g. +49 / +41) *"), text: $phone)
                .keyboardType(.phonePad)
                .padding(12)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

            HStack {
                Group {
                    if passwordVisible {
                        TextField(state.t("Passwort (min. 6 Zeichen) *", "Password (min. 6 chars) *"), text: $password)
                    } else {
                        SecureField(state.t("Passwort (min. 6 Zeichen) *", "Password (min. 6 chars) *"), text: $password)
                    }
                }
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .foregroundStyle(.white)

                Button {
                    passwordVisible.toggle()
                } label: {
                    Image(systemName: passwordVisible ? "eye.slash" : "eye")
                        .foregroundStyle(.secondary)
                }
            }
            .padding(12)
            .background(Color.white.opacity(0.06))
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
                activeLegalTab = .agb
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
                            : state.t("REGISTRIEREN & ANMELDEN", "REGISTER & SIGN IN")
                    )
                }
                .font(.headline.weight(.heavy))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 15)
                .background(Color.amberAccent)
                .foregroundStyle(.black)
                .clipShape(Capsule())
            }
            .disabled(loading)

            HStack(spacing: 4) {
                Spacer()
                Text(state.t("Bereits ein Konto?", "Already have an account?"))
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                Button {
                    errorMsg = nil
                    mode = .login
                } label: {
                    Text(state.t("ZUM LOGIN", "SIGN IN"))
                        .font(.footnote.weight(.heavy))
                        .underline()
                        .foregroundStyle(.amberAccent)
                }
                Spacer()
            }
            .padding(.top, 4)
        }
        .padding()
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private var bottomLegalBar: some View {
        VStack(spacing: 0) {
            Divider()
                .overlay(Color.amberAccent.opacity(0.45))
            HStack(spacing: 18) {
                legalBarButton(.impressum, state.t("Impressum", "Legal Notice"))
                legalBarButton(.datenschutz, state.t("Datenschutz", "Privacy"))
                legalBarButton(.agb, state.t("AGB", "Terms"))
                legalBarButton(.kontakt, state.t("Kontakt", "Contact"))
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(Color(red: 0.06, green: 0.09, blue: 0.14))
        }
    }

    private func legalBarButton(_ tab: LegalTab, _ label: String) -> some View {
        Button {
            activeLegalTab = tab
        } label: {
            Text(label)
                .font(.caption.weight(.medium))
                .foregroundStyle(.white)
        }
    }

    private func handleRegister() async {
        errorMsg = nil
        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanPhone = InputFormatters.normalizeEditablePhone(phone)
        let cleanAddr = streetAddress.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanSpot = spotDescription.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !cleanName.isEmpty, !cleanEmail.isEmpty, !cleanPhone.isEmpty,
              !cleanAddr.isEmpty, !cleanSpot.isEmpty else {
            errorMsg = state.t(
                "Bitte alle Pflichtfelder inklusive Adresse und Wohnort ausfüllen.",
                "Please fill in all mandatory fields including address and city."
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
            state.applyAuthenticatedAccount(profile, stayLoggedIn: true)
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
            state.applyAuthenticatedAccount(profile, stayLoggedIn: stayLoggedIn)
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
            state.applyAuthenticatedAccount(profile, stayLoggedIn: stayLoggedIn)
        } catch {
            errorMsg = error.localizedDescription
        }
    }
}
