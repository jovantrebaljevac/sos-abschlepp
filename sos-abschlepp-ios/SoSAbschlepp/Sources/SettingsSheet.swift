import SwiftUI

struct SettingsSheet: View {
    @Bindable var state: AppState
    @Environment(\.dismiss) private var dismiss
    @State private var pingResult: String?
    @State private var testing = false
    @State private var showLegal = false
    @State private var showDeleteConfirm = false
    @State private var deleting = false
    @State private var deleteError: String?

    var body: some View {
        NavigationStack {
            Form {
                if state.isAuthenticated {
                    Section(state.t("Konto / Account", "Account")) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(state.reporterName)
                                .font(.subheadline.weight(.bold))
                            Text("\(state.reporterEmail) • \(state.accountId)")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        Button {
                            state.logout()
                            dismiss()
                        } label: {
                            Label(state.t("Abmelden", "Sign Out"), systemImage: "rectangle.portrait.and.arrow.right")
                        }

                        Button(role: .destructive) {
                            showDeleteConfirm = true
                        } label: {
                            HStack {
                                Label(
                                    state.t("Konto dauerhaft löschen", "Delete Account Permanently"),
                                    systemImage: "trash.fill"
                                )
                                Spacer()
                                if deleting { ProgressView() }
                            }
                        }
                        .disabled(deleting)

                        if let deleteError {
                            Text(deleteError)
                                .font(.caption)
                                .foregroundStyle(.red)
                        }
                    }
                }

                Section(state.t("Sprache / Language", "Language")) {
                    Picker(state.t("Sprache", "Language"), selection: $state.lang) {
                        Text("Deutsch (DE)").tag(AppLang.de)
                        Text("English (EN)").tag(AppLang.en)
                    }
                    .pickerStyle(.segmented)
                }

                Section(state.t("Server-Verbindung (Cloud / Berlin VPS)", "Server Connection")) {
                    TextField("https://sos-abschlepp.netlify.app", text: $state.serverBaseUrl)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .font(.footnote.monospaced())

                    Button {
                        Task { await testConnection() }
                    } label: {
                        HStack {
                            Text(state.t("Verbindung testen", "Test Server Connection"))
                            Spacer()
                            if testing { ProgressView() }
                        }
                    }

                    if let pingResult {
                        Text(pingResult)
                            .font(.caption)
                            .foregroundStyle(pingResult.contains("OK") ? .green : .red)
                    }
                }

                Section(state.t("Rechtliches", "Legal Information")) {
                    Button {
                        showLegal = true
                    } label: {
                        HStack {
                            Label(
                                state.t(
                                    "AGB, Widerrufsrecht, Datenschutz & Impressum",
                                    "Terms (AGB), Withdrawal, Privacy & Impressum"
                                ),
                                systemImage: "doc.text"
                            )
                            Spacer()
                            Image(systemName: "chevron.right")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }

                    Text("SOS Abschlepp App • v1.3.1")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle(state.t("Einstellungen", "Settings"))
            .sheet(isPresented: $showLegal) {
                LegalSheet(state: state)
            }
            .alert(
                state.t("Konto wirklich löschen?", "Delete Account Permanently?"),
                isPresented: $showDeleteConfirm
            ) {
                Button(state.t("Abbrechen", "Cancel"), role: .cancel) {}
                Button(state.t("Endgültig löschen", "Delete Forever"), role: .destructive) {
                    Task { await performDeleteAccount() }
                }
            } message: {
                Text(
                    state.t(
                        "Alle gespeicherten Kontodaten werden gemäß DSGVO dauerhaft entfernt.",
                        "All stored account details will be permanently removed under GDPR."
                    )
                )
            }
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(state.t("Fertig", "Done")) {
                        dismiss()
                    }
                }
            }
        }
    }

    private func testConnection() async {
        testing = true
        defer { testing = false }
        do {
            let ok = try await APIClient(baseUrl: state.serverBaseUrl).ping()
            pingResult = ok
                ? state.t("OK — Server verbunden!", "OK — Server connected!")
                : state.t("Server nicht erreichbar.", "Server unreachable.")
        } catch {
            pingResult = error.localizedDescription
        }
    }

    private func performDeleteAccount() async {
        deleting = true
        deleteError = nil
        defer { deleting = false }
        do {
            try await APIClient(baseUrl: state.serverBaseUrl).deleteAccount(
                email: state.reporterEmail,
                accountId: state.accountId
            )
            state.deleteLocalAccount()
            dismiss()
        } catch {
            deleteError = error.localizedDescription
        }
    }
}
