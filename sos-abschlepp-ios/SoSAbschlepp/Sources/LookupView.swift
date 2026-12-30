import SwiftUI

struct LookupView: View {
    @Bindable var state: AppState
    @State private var isForeignPlate: Bool = false
    @State private var query: String = ""
    @State private var ort: String = "Berlin"
    @State private var authorizedInterest: Bool = false
    @State private var lookupError: String?

    @State private var searching = false
    @State private var searched = false
    @State private var info = YardInfoResponse(
        found: false,
        caseNumber: nil,
        licensePlate: nil,
        status: nil,
        statusLabelDe: nil,
        towedFromAddress: nil,
        yardName: "SoS Abschlepp Verwahrhof Berlin-Lichtenberg",
        yardAddress: "Herzbergstraße 84, 10365 Berlin",
        yardPhone: "+381641211193",
        yardHours: "Mo–So 00:00–24:00 (24/7)",
        baseFeeEur: 265,
        dailyStorageEur: 22,
        paymentMethods: ["EC-/Girocard", "Kreditkarte", "Barzahlung", "Überweisung"]
    )

    @State private var wCaseOrPlate: String = ""
    @State private var wName: String = ""
    @State private var wEmail: String = ""
    @State private var wPhone: String = ""
    @State private var wReason: String = ""
    @State private var wSending = false
    @State private var wFeedback: String?
    @State private var showObjectionSheet = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    interactiveFreischaltenCard

                    if searched && info.found == true {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("\(info.caseNumber ?? "") • \(info.licensePlate ?? "")")
                                .font(.subheadline.weight(.bold).monospaced())
                                .foregroundStyle(.green)
                            if let lbl = info.statusLabelDe {
                                Text(lbl)
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(.white)
                            }
                            if let addr = info.towedFromAddress {
                                Text("\(state.t("Abgeschleppt von:", "Towed from:")) \(addr)")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                            Text(
                                "\(state.t("Tarif:", "Fee:")) \(info.baseFeeEur ?? 265) € + \(info.dailyStorageEur ?? 22) €/\(state.t("Tag", "day"))"
                            )
                            .font(.caption.monospaced())
                            .foregroundStyle(.amberAccent)
                        }
                        .padding()
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Color.green.opacity(0.12))
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                    } else if searched {
                        Text(
                            state.t(
                                "Kein aktiver Vorgang zu diesem Kennzeichen & Ort gefunden. Rufen Sie bei akutem Fall bitte unsere 24/7-Leitstelle an.",
                                "No active case found for this plate & location. Please call our 24/7 hotline directly."
                            )
                        )
                        .font(.caption)
                        .foregroundStyle(.amberAccent)
                    }

                    if let telUrl = URL(string: "tel:\(info.yardPhone.replacingOccurrences(of: " ", with: ""))") {
                        Link(destination: telUrl) {
                            Label(
                                "\(info.yardPhone) — \(state.t("24/7 Anrufen", "Call 24/7"))",
                                systemImage: "phone.fill"
                            )
                            .font(.headline.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 16)
                            .background(Color.green)
                            .foregroundStyle(.black)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                    }

                    VStack(alignment: .leading, spacing: 10) {
                        Label(info.yardName, systemImage: "mappin.and.ellipse")
                            .font(.headline)
                            .foregroundStyle(.amberAccent)
                        Text(info.yardAddress)
                            .font(.subheadline)
                            .foregroundStyle(.white)
                        Label(
                            state.t(info.yardHours, "Mon–Sun 00:00–24:00 (24/7 upon call)"),
                            systemImage: "clock"
                        )
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        Label(
                            (info.paymentMethods ?? ["EC-Karte", "Bar"]).joined(separator: " • "),
                            systemImage: "creditcard"
                        )
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    }
                    .padding()
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.white.opacity(0.05))
                    .clipShape(RoundedRectangle(cornerRadius: 16))

                    Button {
                        if wCaseOrPlate.isEmpty { wCaseOrPlate = query }
                        showObjectionSheet = true
                    } label: {
                        Label(
                            state.t("Widerspruch / Beschwerde einreichen", "Submit Driver Objection"),
                            systemImage: "scalemass.fill"
                        )
                        .font(.subheadline.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Color.white.opacity(0.06))
                        .foregroundStyle(.amberAccent)
                        .overlay(
                            RoundedRectangle(cornerRadius: 12)
                                .stroke(Color.amberAccent.opacity(0.45), lineWidth: 1)
                        )
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }
                .padding()
            }
            .background(Color(red: 0.024, green: 0.035, blue: 0.075).ignoresSafeArea())
            .navigationTitle(state.t("Fahrzeug-Abfrage & Widerspruch", "Vehicle Lookup & Objection"))
            .task {
                if let fetched = try? await APIClient(baseUrl: state.serverBaseUrl).fetchYardInfo() {
                    info = fetched
                }
            }
            .sheet(isPresented: $showObjectionSheet) {
                NavigationStack {
                    ScrollView {
                        widerspruchCard
                            .padding()
                    }
                    .background(Color(red: 0.024, green: 0.035, blue: 0.075).ignoresSafeArea())
                    .navigationTitle(state.t("Widerspruch einreichen", "Submit Objection"))
                    .navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .topBarTrailing) {
                            Button(state.t("Schließen", "Close")) {
                                showObjectionSheet = false
                            }
                            .foregroundStyle(.amberAccent)
                        }
                    }
                }
            }
        }
    }

    private var interactiveFreischaltenCard: some View {
        VStack(alignment: .leading, spacing: 0) {
            // Amber header banner
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("SOS ABSCHLEPP • BERLIN 24/7")
                        .font(.caption2.weight(.heavy))
                        .foregroundStyle(.black.opacity(0.75))
                    Text(state.t("Freischalten & Status", "Release & Status"))
                        .font(.title3.weight(.heavy))
                        .foregroundStyle(.black)
                }
                Spacer()
                Image(systemName: "wave.3.right.circle.fill")
                    .font(.title2)
                    .foregroundStyle(.black.opacity(0.8))
            }
            .padding()
            .background(Color.amberAccent)

            VStack(alignment: .leading, spacing: 14) {
                Text(state.t("KFZ-Kennzeichen *", "License Plate *"))
                    .font(.caption.weight(.bold))
                    .foregroundStyle(.white)

                // Interactive EU License Plate
                HStack(spacing: 0) {
                    if isForeignPlate {
                        VStack(spacing: 2) {
                            Image(systemName: "globe")
                                .font(.caption)
                            Text("INT")
                                .font(.caption2.weight(.heavy))
                        }
                        .foregroundStyle(.amberAccent)
                        .frame(width: 44, height: 54)
                        .background(Color(red: 0.12, green: 0.16, blue: 0.24))
                    } else {
                        VStack(spacing: 2) {
                            Image(systemName: "circle.dotted")
                                .font(.system(size: 13, weight: .bold))
                                .foregroundStyle(.yellow)
                            Text("D")
                                .font(.caption.weight(.heavy))
                                .foregroundStyle(.white)
                        }
                        .frame(width: 44, height: 54)
                        .background(Color(red: 0.0, green: 0.20, blue: 0.60))
                    }

                    TextField(
                        isForeignPlate ? "W-12345X / BER-2026-DEMO" : "B-SOS-2026",
                        text: Binding(
                            get: { query },
                            set: { newVal in
                                lookupError = nil
                                if isForeignPlate {
                                    query = newVal.uppercased()
                                } else {
                                    query = InputFormatters.formatGermanPlateInput(newVal, prev: query)
                                }
                            }
                        )
                    )
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
                    .font(.system(size: 22, weight: .heavy, design: .monospaced))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 12)
                    .frame(height: 54)
                    .background(Color.white)
                }
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(
                    RoundedRectangle(cornerRadius: 12)
                        .stroke(Color.amberAccent.opacity(0.6), lineWidth: 1.5)
                )

                Button {
                    isForeignPlate.toggle()
                    query = ""
                    lookupError = nil
                } label: {
                    HStack(spacing: 6) {
                        Text(
                            isForeignPlate
                                ? state.t("Deutsches Kennzeichen (D) eingeben", "Enter German plate (D)")
                                : state.t("Ein ausländisches Kennzeichen eingeben", "Enter a foreign license plate")
                        )
                        Image(systemName: "arrow.trianglehead.2.clockwise")
                    }
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.amberAccent)
                }

                if !isForeignPlate {
                    HStack(alignment: .top, spacing: 6) {
                        Image(systemName: "info.circle.fill")
                            .font(.caption)
                            .foregroundStyle(.amberAccent)
                        Text(
                            state.t(
                                "Leerzeichen eingeben, um zum nächsten Abschnitt zu wechseln.",
                                "Use spaces to advance between license plate segments."
                            )
                        )
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                    }
                }

                VStack(alignment: .leading, spacing: 6) {
                    Text(state.t("Ort des Fahrzeugs *", "Vehicle Location *"))
                        .font(.caption.weight(.bold))
                        .foregroundStyle(.white)

                    Picker("Ort", selection: $ort) {
                        Text(state.t("Berlin (Alle Bezirke)", "Berlin (All Districts)")).tag("Berlin")
                        ForEach(BerlinBezirke.all, id: \.self) { b in
                            Text("Berlin — \(b)").tag(b)
                        }
                    }
                    .pickerStyle(.menu)
                    .tint(.white)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(10)
                    .background(Color.white.opacity(0.06))
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                }

                Toggle(isOn: $authorizedInterest) {
                    Text(
                        state.t(
                            "Ich bestätige, Halter oder berechtigter Fahrer zu sein und ein berechtigtes Interesse an der Klärung zu haben. *",
                            "I confirm I am the holder or authorized driver with a legitimate interest. *"
                        )
                    )
                    .font(.caption2)
                    .foregroundStyle(.white)
                }
                .tint(.amberAccent)

                if let lookupError {
                    Text(lookupError)
                        .font(.caption)
                        .foregroundStyle(.red)
                }

                Button {
                    Task { await performLookup() }
                } label: {
                    HStack {
                        if searching { ProgressView().tint(.black) }
                        Text(
                            searching
                                ? state.t("WIRD GEPRÜFT...", "CHECKING...")
                                : state.t("STATUS ABFRAGEN", "CHECK STATUS")
                        )
                    }
                    .font(.subheadline.weight(.heavy))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .background(Color.amberAccent)
                    .foregroundStyle(.black)
                    .clipShape(Capsule())
                }
                .disabled(searching)
            }
            .padding()
        }
        .background(Color.white.opacity(0.05))
        .clipShape(RoundedRectangle(cornerRadius: 20))
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(Color.amberAccent.opacity(0.3), lineWidth: 1)
        )
    }

    private var widerspruchCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(state.t("Widerspruch einreichen", "Submit Objection (Widerspruch)"))
                .font(.headline)
                .foregroundStyle(.white)

            TextField(state.t("Kennzeichen / Fall-ID *", "Plate / Case ID *"), text: $wCaseOrPlate)
                .padding(10)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            TextField(state.t("Name *", "Name *"), text: $wName)
                .padding(10)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            TextField(state.t("E-Mail *", "Email *"), text: $wEmail)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .padding(10)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            HStack(spacing: 8) {
                Text("+49")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(.amberAccent)
                    .padding(.leading, 10)
                TextField(
                    state.t("176 1234567 (optional)", "176 1234567 (optional)"),
                    text: Binding(
                        get: { wPhone },
                        set: { wPhone = InputFormatters.stripDePhonePrefix($0) }
                    )
                )
                .keyboardType(.phonePad)
                .padding(.vertical, 10)
                .padding(.trailing, 10)
                .foregroundStyle(.white)
            }
            .background(Color.white.opacity(0.06))
            .clipShape(RoundedRectangle(cornerRadius: 10))
            TextField(state.t("Begründung *", "Reason for objection *"), text: $wReason)
                .padding(10)
                .background(Color.white.opacity(0.06))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 10))

            if let wFeedback {
                Text(wFeedback)
                    .font(.caption)
                    .foregroundStyle(.amberAccent)
            }

            Button {
                Task { await sendObjection() }
            } label: {
                Text(wSending ? "..." : state.t("Widerspruch absenden", "Submit Objection"))
                    .font(.subheadline.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Color.amberAccent.opacity(0.2))
                    .foregroundStyle(.amberAccent)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .disabled(wSending)
        }
        .padding()
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }

    private func performLookup() async {
        lookupError = nil
        let cleaned = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleaned.isEmpty else {
            lookupError = state.t(
                "Bitte KFZ-Kennzeichen eingeben.",
                "Please enter your license plate."
            )
            return
        }
        guard authorizedInterest else {
            lookupError = state.t(
                "Bitte DSGVO-Bestätigung als Halter/Fahrer ankreuzen.",
                "Please confirm GDPR authorization checkbox."
            )
            return
        }

        searching = true
        defer { searching = false }
        if let fetched = try? await APIClient(baseUrl: state.serverBaseUrl).fetchYardInfo(
            query: cleaned,
            ort: ort
        ) {
            info = fetched
            if let num = fetched.caseNumber {
                wCaseOrPlate = num
            }
        }
        searched = true
    }

    private func sendObjection() async {
        guard !wCaseOrPlate.isEmpty, !wName.isEmpty, !wEmail.isEmpty, !wReason.isEmpty else {
            wFeedback = state.t("Bitte alle Pflichtfelder ausfüllen.", "Please fill in all fields.")
            return
        }
        wSending = true
        defer { wSending = false }
        do {
            let res = try await APIClient(baseUrl: state.serverBaseUrl).submitObjection(
                ObjectionRequest(
                    caseNumberOrPlate: wCaseOrPlate,
                    driverName: wName,
                    driverEmail: wEmail,
                    driverPhone: InputFormatters.formatDePhone(wPhone),
                    reason: wReason
                )
            )
            wFeedback = "\(res.objectionId): \(res.message)"
            wReason = ""
        } catch {
            wFeedback = error.localizedDescription
        }
    }
}
